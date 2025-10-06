import {
  Client,
  GatewayIntentBits,
  Partials,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  EmbedBuilder,
  ChannelType,
  PermissionsBitField,
  Events
} from 'discord.js';
import 'dotenv/config';
import fs from 'fs';
import { SETTINGS } from './config/settings.js';

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
  partials: [Partials.Channel]
});

const DATA_PATH = './data/equipos.json';
function loadData(){ return JSON.parse(fs.readFileSync(DATA_PATH)); }
function saveData(d){ fs.writeFileSync(DATA_PATH, JSON.stringify(d, null,2)); }

client.once('ready', () => {
  console.log(`✅ ${SETTINGS.BOT_NAME} conectado como ${client.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (interaction.isChatInputCommand()) {
    const name = interaction.commandName;
    if (name === 'setup') {
      if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) return interaction.reply({ content: 'No tienes permisos', ephemeral: true });
      const guild = interaction.guild;
      for (const ch of Object.values(SETTINGS.CHANNELS)) {
        if (!guild.channels.cache.find(c=>c.name===ch)) {
          await guild.channels.create({ name: ch, type: ChannelType.GuildText });
        }
      }
      return interaction.reply({ content: `${SETTINGS.EMOJIS.check} Canales base creados/asegurados.`, ephemeral: true });
    }

    if (name === 'crear-equipo') {
      const tipo = interaction.options.getString('tipo');
      const nombre = interaction.options.getString('nombre');
      const limits = SETTINGS.TEAM_LIMITS;
      const max = limits[tipo] || SETTINGS.DEFAULT_TEAM_SIZE;
      // save
      const equipos = loadData();
      if (equipos.find(e=>e.nombre===nombre)) return interaction.reply({ content: SETTINGS.EMOJIS.error + ' Nombre ya existe', ephemeral:true});
      const nuevo = { nombre, tipo, creador: interaction.user.id, miembros: [interaction.user.id], roles: {}, max };
      for (const r of SETTINGS.ROLE_TYPES) nuevo.roles[r]=[];
      nuevo.roles['dps'].push(interaction.user.id);
      equipos.push(nuevo);
      saveData(equipos);

      const embed = new EmbedBuilder()
        .setTitle(`${SETTINGS.EMOJIS[tipo] || ''} Equipo ${nombre}`)
        .setDescription(`Tipo: **${tipo}**\nCreador: <@${interaction.user.id}>\nMax: **${max}**`)
        .setFooter({ text: SETTINGS.BOT_NAME })
        .setTimestamp();

      const joinBtn = new ButtonBuilder().setCustomId(`unirse_${nombre}`).setLabel('Unirme').setEmoji(SETTINGS.EMOJIS.check).setStyle(ButtonStyle.Success);
      await interaction.guild.channels.fetch();
      const recruit = interaction.guild.channels.cache.find(c=>c.name===SETTINGS.CHANNELS.recruit);
      if (!recruit) return interaction.reply({ content: SETTINGS.EMOJIS.error + ' Canal de reclutamiento no existe. Ejecuta /setup', ephemeral:true });
      await recruit.send({ embeds:[embed], components: [new ActionRowBuilder().addComponents(joinBtn)] });
      return interaction.reply({ content: SETTINGS.EMOJIS.check + ' Equipo creado y publicado.', ephemeral:true });
    }

    if (name === 'unirse-equipo') {
      const nombre = interaction.options.getString('nombre');
      const equipos = loadData();
      const equipo = equipos.find(e=>e.nombre===nombre);
      if (!equipo) return interaction.reply({ content: SETTINGS.EMOJIS.error + ' Equipo no existe', ephemeral:true });
      // show role menu
      const menu = new StringSelectMenuBuilder().setCustomId('role_select_'+nombre).setPlaceholder('Elige un rol');
      const opts = SETTINGS.ROLE_TYPES.map(r=>({ label: r, value: r, emoji: SETTINGS.EMOJIS[r] || undefined }));
      menu.addOptions(opts);
      await interaction.reply({ content: 'Selecciona rol:', components: [new ActionRowBuilder().addComponents(menu)], ephemeral:true});
    }

    if (name === 'panel') {
      const recruit = interaction.guild.channels.cache.find(c=>c.name===SETTINGS.CHANNELS.recruit);
      if (!recruit) return interaction.reply({ content: SETTINGS.EMOJIS.error + ' Canal de reclutamiento no existe. Ejecuta /setup', ephemeral:true });
      const embed = new EmbedBuilder().setTitle('📋 Panel de Creación').setDescription('Usa los botones para crear o listar equipos').setFooter({ text: SETTINGS.BOT_NAME });
      const createBtn = new ButtonBuilder().setCustomId('panel_create').setLabel('Crear Equipo').setStyle(ButtonStyle.Primary).setEmoji(SETTINGS.EMOJIS.grupales);
      const listBtn = new ButtonBuilder().setCustomId('panel_list').setLabel('Listar Equipos').setStyle(ButtonStyle.Secondary).setEmoji(SETTINGS.EMOJIS.ping || '📢');
      await recruit.send({ embeds:[embed], components:[new ActionRowBuilder().addComponents(createBtn, listBtn)] });
      return interaction.reply({ content: SETTINGS.EMOJIS.check + ' Panel creado en canal de reclutamiento.', ephemeral:true });
    }

    if (name === 'listar-equipos') {
      const equipos = loadData();
      if (equipos.length===0) return interaction.reply({ content: 'No hay equipos activos.', ephemeral:true });
      const lines = equipos.map(e=>`**${e.nombre}** (${e.tipo}) ${e.miembros.length}/${e.max}`).join('\n');
      return interaction.reply({ content: lines, ephemeral:true });
    }
  }

  // buttons & selects
  if (interaction.isButton()) {
    const cid = interaction.customId;
    if (cid.startsWith('unirse_')) {
      const nombre = cid.replace('unirse_','');
      const equipos = loadData();
      const equipo = equipos.find(e=>e.nombre===nombre);
      if (!equipo) return interaction.reply({ content: SETTINGS.EMOJIS.error + ' Equipo no encontrado', ephemeral:true });
      if (equipo.miembros.includes(interaction.user.id)) return interaction.reply({ content: 'Ya estás en el equipo', ephemeral:true });
      // open role menu via DM-like ephemeral select
      const menu = new StringSelectMenuBuilder().setCustomId('role_select_'+nombre).setPlaceholder('Elige tu rol');
      menu.addOptions(SETTINGS.ROLE_TYPES.map(r=>({ label: r, value: r, emoji: SETTINGS.EMOJIS[r] })));
      await interaction.reply({ content: 'Selecciona tu rol para el equipo:', components: [new ActionRowBuilder().addComponents(menu)], ephemeral: true });
    }
  }

  if (interaction.isStringSelectMenu()) {
    const cid = interaction.customId;
    if (cid.startsWith('role_select_')) {
      const nombre = cid.replace('role_select_','');
      const sel = interaction.values[0];
      const equipos = loadData();
      const equipo = equipos.find(e=>e.nombre===nombre);
      if (!equipo) return interaction.reply({ content: SETTINGS.EMOJIS.error + ' Equipo no encontrado', ephemeral:true });
      // remove from any previous role
      for (const r of Object.keys(equipo.roles)) {
        equipo.roles[r] = equipo.roles[r].filter(id=> id !== interaction.user.id);
      }
      equipo.roles[sel].push(interaction.user.id);
      if (!equipo.miembros.includes(interaction.user.id)) equipo.miembros.push(interaction.user.id);
      saveData(equipos);
      // send status update
      const resumen = Object.entries(equipo.roles).map(([r,list])=>`**${r}**: ${list.length}`).join('\n');
      await interaction.reply({ content: SETTINGS.EMOJIS.check + ` Te uniste a ${nombre} como ${sel}.\n${resumen}`, ephemeral:true });

      // if full -> create voice channel and notify
      if (equipo.miembros.length >= equipo.max) {
        const guild = interaction.guild;
        const name = `${SETTINGS.EMOJIS.voice} ${nombre}`;
        const vc = await guild.channels.create({ name, type: ChannelType.GuildVoice, permissionOverwrites: equipo.miembros.map(id=>({ id, allow: [PermissionsBitField.Flags.Connect, PermissionsBitField.Flags.ViewChannel] })) });
        // notify in recruit channel
        const recruit = guild.channels.cache.find(c=>c.name===SETTINGS.CHANNELS.recruit);
        if (recruit) await recruit.send({ content: SETTINGS.EMOJIS.check + ` Equipo **${nombre}** completo. Canal de voz creado: <#${vc.id}>` });
      }
    }
  }
});

client.login(process.env.TOKEN);

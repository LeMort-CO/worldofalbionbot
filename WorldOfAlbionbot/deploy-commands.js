import { REST, Routes } from 'discord.js';
import 'dotenv/config';

const commands = [
  {
    name: 'setup',
    description: 'Crea los canales base del servidor'
  },
  {
    name: 'crear-equipo',
    description: 'Crea un equipo',
    options: [
      { name: 'tipo', type: 3, description: 'Tipo de equipo', required: true },
      { name: 'nombre', type: 3, description: 'Nombre del equipo', required: true }
    ]
  },
  {
    name: 'unirse-equipo',
    description: 'Unirse a un equipo',
    options: [
      { name: 'nombre', type: 3, description: 'Nombre del equipo', required: true }
    ]
  },
  {
    name: 'panel',
    description: 'Crea un panel fijo en canal de reclutamiento'
  },
  {
    name: 'listar-equipos',
    description: 'Lista equipos activos'
  }
];

const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID;

if (!clientId || !guildId) {
  console.error('CLIENT_ID o GUILD_ID faltan en .env');
  process.exit(1);
}

(async () => {
  try {
    console.log('🚀 Registrando comandos...');
    await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: commands });
    console.log('✅ Comandos registrados correctamente.');
  } catch (e) {
    console.error('Error:', e);
  }
})();

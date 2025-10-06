# WorldOfAlbionbot

Proyecto listo para Linux Mint / Node.js.  
Configurar `.env` copiando `.env.example` y completando TOKEN, CLIENT_ID y GUILD_ID.

Instalación:
```bash
npm install
cp .env.example .env
# editar .env con tu token y IDs
npm run deploy
npm start
```

Funciones incluidas:
- /setup: crea canales base
- /crear-equipo tipo nombre: crea embed y panel en #buscando-jugadores
- /unirse-equipo nombre: menu rol, autogestion, crea canal de voz cuando se completa
- /panel: crea mensaje fijo para abrir creación/registro
- Emojis y límites configurables en config/settings.js


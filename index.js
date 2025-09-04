const { Client, GatewayIntentBits, Collection } = require("discord.js");
const fs = require("fs");
const config = require("./config.json");

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

client.commands = new Collection();

// =====================================
// Cargar todos los comandos de /commands
// =====================================
const commandFiles = fs.readdirSync("./commands").filter(file => file.endsWith(".js"));
for (const file of commandFiles) {
    try {
        const command = require(`./commands/${file}`);
        if (!command.name || !command.execute) {
            console.log(`⚠️ El comando ${file} no tiene name o execute. Se ignorará.`);
            continue;
        }
        client.commands.set(command.name, command);
        console.log(`✅ Comando cargado: ${command.name}`);
    } catch (err) {
        console.log(`❌ Error cargando comando ${file}:`, err);
    }
}

// =====================================
// Prefijo "!"
// =====================================
client.on("messageCreate", async (message) => {
    if (!message.content.startsWith(config.prefix) || message.author.bot) return;

    const args = message.content.slice(config.prefix.length).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();

    if (!client.commands.has(commandName)) return;

    try {
        const command = client.commands.get(commandName);
        if (command.execute) await command.execute(message, args);
    } catch (err) {
        console.error(err);
        message.reply("❌ Ocurrió un error al ejecutar el comando.");
    }
});

// =====================================
// Slash Commands "/"
// =====================================
client.on("interactionCreate", async interaction => {
    if (!interaction.isCommand()) return;

    const dbPath = "./database.json";
    let db = fs.existsSync(dbPath) ? require(dbPath) : {};
    function saveDB() {
        fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
    }

    const { commandName, options } = interaction;
    if (!client.commands.has(commandName)) return;

    try {
        const command = client.commands.get(commandName);
        if (command.executeSlash) {
            await command.executeSlash(interaction, options, db, saveDB);
        } else {
            await interaction.reply("❌ Este comando no está disponible como Slash Command.");
        }
    } catch (err) {
        console.error(err);
        await interaction.reply("❌ Ocurrió un error al ejecutar el comando.");
    }
});

client.once("ready", () => {
    console.log(`✅ Bot conectado como ${client.user.tag}`);
});

client.login(config.token);

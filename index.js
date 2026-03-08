require("dns").setDefaultResultOrder("ipv4first");
require("dotenv").config();
require("dotenv").config();

const { Client, GatewayIntentBits } = require("discord.js");
const express = require("express");

// ===============================
// 環境変数
// ===============================
const TOKEN = process.env.TOKEN;
const TARGET_USER_ID = process.env.TARGET_USER_ID;
const NOTIFY_USER_ID = process.env.NOTIFY_USER_ID;

console.log("ENV CHECK");
console.log("TOKEN exists:", !!TOKEN);
console.log("TARGET_USER_ID:", TARGET_USER_ID);
console.log("NOTIFY_USER_ID:", NOTIFY_USER_ID);

if (!TOKEN || !TARGET_USER_ID || !NOTIFY_USER_ID) {
  console.error("環境変数不足");
  process.exit(1);
}

// ===============================
// Express (UptimeRobot)
// ===============================
const app = express();

app.get("/", (req, res) => {
  console.log("Ping received from uptime");
  res.send("Bot alive");
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log("Web server running on port", PORT);
});

// ===============================
// Discord Client
// ===============================
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildVoiceStates
  ]
});

// ===============================
// 起動
// ===============================
client.once("ready", () => {

  console.log("================================");
  console.log("Discord READY EVENT");
  console.log("Bot:", client.user.tag);
  console.log("Guild count:", client.guilds.cache.size);
  console.log("================================");

});

// ===============================
// Presence
// ===============================
client.on("presenceUpdate", async (oldPresence, newPresence) => {

  try {

    console.log("presenceUpdate fired");

    if (!newPresence) {
      console.log("newPresence null");
      return;
    }

    const userId = newPresence.userId;

    console.log("Presence user:", userId);

    if (userId !== TARGET_USER_ID) {
      console.log("Not target user");
      return;
    }

    const before = oldPresence?.status || "offline";
    const after = newPresence.status;

    console.log("Status change:", before, "->", after);

    const notifyUser = await client.users.fetch(NOTIFY_USER_ID);

    await notifyUser.send(
      `ステータス変更\n${before} -> ${after}`
    );

    console.log("DM送信成功");

  } catch (err) {

    console.error("presenceUpdate error");
    console.error(err);

  }

});

// ===============================
// VC
// ===============================
client.on("voiceStateUpdate", async (oldState, newState) => {

  try {

    console.log("voiceStateUpdate fired");

    const userId = newState.id;

    if (userId !== TARGET_USER_ID) return;

    let message = null;

    if (!oldState.channel && newState.channel) {
      message = "VC参加: " + newState.channel.name;
    }

    if (oldState.channel && !newState.channel) {
      message = "VC退出: " + oldState.channel.name;
    }

    if (!message) return;

    const notifyUser = await client.users.fetch(NOTIFY_USER_ID);

    await notifyUser.send(message);

    console.log("VC通知成功");

  } catch (err) {

    console.error("voiceStateUpdate error");
    console.error(err);

  }

});

// ===============================
// Discord errors
// ===============================
client.on("error", (err) => {
  console.error("Discord client error");
  console.error(err);
});

client.on("warn", (warn) => {
  console.warn("Discord warning");
  console.warn(warn);
});

client.on("shardError", (err) => {
  console.error("Shard error");
  console.error(err);
});

client.on("shardDisconnect", (event, id) => {
  console.error("Shard disconnect", id);
});

client.on("shardReconnecting", (id) => {
  console.warn("Shard reconnecting", id);
});

// ===============================
// Node errors
// ===============================
process.on("uncaughtException", (err) => {
  console.error("UNCAUGHT EXCEPTION");
  console.error(err);
});

process.on("unhandledRejection", (reason) => {
  console.error("UNHANDLED PROMISE REJECTION");
  console.error(reason);
});

// ===============================
// Login
// ===============================
console.log("Discordログイン開始");

client.login(TOKEN)
  .then(() => {
    console.log("Discord login promise resolved");
  })
  .catch((err) => {
    console.error("Discord login failed");
    console.error(err);
  });

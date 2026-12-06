const http = require('http');
http.createServer((req, res) => { res.writeHead(200); res.end('Bot en ligne'); }).listen(process.env.PORT || 3000);
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys')
const pino = require('pino')

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('auth')
  const sock = makeWASocket({
    logger: pino({ level: 'silent' }),
    auth: state,
    browser: ['SERVITEUR DE MANOU', 'Chrome', '1.0']
  })

  setTimeout(async () => {
  if (!state.creds.registered) {
    try {
      const numero = process.env.NUMERO
      const code = await sock.requestPairingCode(numero)
      console.log("TON CODE DE JUMELAGE : " + code)
    } catch (e) {
      console.log("ERREUR CODE : " + e.message)
    }
  }
}, 8000)
  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect } = update
    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut
      if (shouldReconnect) start()
    } else if (connection === 'open') {
      console.log('👑 SERVITEUR DE MANOU EN LIGNE')
    }
  })

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0]
    if (!msg.message || msg.key.fromMe) return
    const from = msg.key.remoteJid
    const body = msg.message.conversation || msg.message.extendedTextMessage?.text || ''
    if (!body) return
    const text = body.toLowerCase()

    // REGLE D'OR : TOUJOURS COMMENCER PAR 👑
    let reply = ''

    if (text.includes('salut') || text.includes('bonjour') || text.includes('yo') || text.includes('coucou')) {
      reply = `👑 Salut mon boss 🔥 Bienvenue chez Serviteur de Manou, je suis là pour toi ✨ Tu veux quoi ? Devoirs, discussion, ou détente ?`
    } else if (text.includes('fatigu') || text.includes('triste') || text.includes('stress') || text.includes('détendre')) {
      reply = `👑 Ah mon frère, je te comprends 😴 Tu veux qu'on discute un peu pour te détendre ? 😎 Dis-moi ce qui te fatigue, je suis là 👑`
    } else if (text.includes('devoir') || text.includes('exercice') || text.includes('maths') || text.includes('cours')) {
      reply = `👑 Pour tes devoirs 📚 envoie-moi ta question, je t'explique tout proprement 👑 C'est quoi l'exercice ?`
    } else if (text.includes('qui es-tu') || text.includes('tu es qui') || text.includes('menu')) {
      reply = `👑 Je suis Serviteur de Manou 👑 Ton serviteur royal ✨ Je peux t'aider pour tes devoirs, discuter avec toi, te motiver, et te détendre 👑 Dis-moi ce que tu veux mon boss 👑`
    } else {
      reply = `👑 J'ai bien reçu mon boss 👑 Tu dis : "${body}" ✨ Dis-moi, tu veux que je t'explique, que je te conseille, ou juste qu'on discute ? 👑`
    }

    await sock.sendMessage(from, { text: reply })
  })
}
start()

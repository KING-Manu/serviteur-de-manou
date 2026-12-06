const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys')
const pino = require('pino')
const http = require('http')

// Petit serveur pour Render - ne pas toucher
http.createServer((req, res) => res.end('BOT EN LIGNE')).listen(process.env.PORT || 3000)

let pairingDemande = false

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('./auth2')
  const { version } = await fetchLatestBaileysVersion()

  const sock = makeWASocket({
    version,
    logger: pino({ level: 'silent' }),
    auth: state,
    browser: ["SERVITEUR", "Chrome", "1.0"]
  })

  sock.ev.on('creds.update', saveCreds)

  // Demande du code de jumelage - UNE SEULE FOIS
  if (!state.creds.registered && !pairingDemande) {
    pairingDemande = true
    setTimeout(async () => {
      try {
        let numero = (process.env.NUMERO || '').replace(/[^0-9]/g, '')
        console.log('DEMANDE DU CODE POUR : ' + numero)
        const code = await sock.requestPairingCode(numero)
        console.log('TON CODE DE JUMELAGE : ' + code)
      } catch (e) {
        console.log('ERREUR CODE : ' + e.message)
        pairingDemande = false
      }
    }, 8000)
  }

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect } = update
    console.log('CONNEXION : ' + connection)

    if (connection === 'close') {
      const raison = lastDisconnect?.error?.output?.statusCode
      console.log('FERME RAISON : ' + raison)
      if (raison !== DisconnectReason.loggedOut) {
        console.log('RECONNEXION DANS 5 SEC...')
        setTimeout(start, 5000)
      } else {
        console.log('DECONNECTE - SUPPRIME auth2 ET REDEMARRE')
      }
    }
    if (connection === 'open') {
      console.log('BOT CONNECTE AVEC SUCCES !')
    }
  })

  // Réponse simple pour tester
  sock.ev.on('messages.upsert', async ({ messages }) => {
    const m = messages[0]
    if (!m.message || m.key.fromMe) return
    const texte = m.message.conversation || m.message.extendedTextMessage?.text || ''
    if (texte.toLowerCase() === 'ping') {
      await sock.sendMessage(m.key.remoteJid, { text: 'pong ! Bot en ligne 👑' })
    }
  })
}

start()

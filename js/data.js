/* CHECK-IN // 03:00 — game data (English, native) */
window.GAME_DATA = {
  totalGuests: 6,

  ui: {
    logoMain: 'CHECK-IN',
    logoSub: '// 03:00',
    hook: '3:00 AM. A rain-soaked motel desk. Everyone you let in must be human.',
    start: 'START SHIFT',
    streamer: 'STREAMER MODE',
    streamerOn: 'ON',
    streamerOff: 'OFF',
    rotateHint: '↻ Rotate your phone for the full view',
    close: 'Close',
    guestAria: 'Guest at the window',
    crtAria: 'CRT CCTV monitor',
    ledgerAria: 'Guest register',
    keyAria: 'Brass key 204 — hand the key',
    shutterAria: 'Red shutter button — pull the shutter down',
    counter: 'GUEST'
  },

  ledger: {
    title: 'NIGHT REGISTER — DEC 28',
    vacant: 'Only one room is vacant tonight: Room 204.',
    rulesTitle: 'NIGHT SHIFT RULES',
    rules: [
      'Guest does not match the register → SHUTTER',
      'Reflection does not match the guest → SHUTTER',
      'CCTV shows anything else → SHUTTER',
      'Nothing wrong → hand over key 204',
      'Hand the key to the wrong thing — and the night ends.'
    ],
    th: {
      time: 'TIME',
      name: 'BOOKING',
      room: 'ROOM',
      look: 'APPEARANCE',
      result: 'RESULT'
    },
    now: '← now',
    endNote: '03:27 — no booking. The register ends here.',
    stampPass: 'PASS',
    stampBlock: 'BLOCKED'
  },

  cctv: {
    cam: 'CAM 02 · HALLWAY',
    rec: 'REC',
    ago: '3 SEC AGO',
    feedAria: 'CCTV feed'
  },

  warn: {
    kicker: 'WARNING 1 / 1',
    title: 'WRONG SHUTTER',
    continue: 'CONTINUE',
    second: 'One more mistake and the shift is over.'
  },

  over: {
    kicker: 'GAME OVER',
    caughtTitle: 'YOU LET IT IN',
    wrongTitle: 'WRONG SHUTTER',
    caughtSub: 'The door is open now.',
    wrongSub: 'That was a real guest.',
    retry: 'TRY AGAIN',
    toTitle: 'TITLE'
  },

  ending: {
    eyebrow: '06:00 AM',
    title: 'DAWN',
    line: 'Morning is coming. You survived the shift.',
    mistakes: 'MISTAKES',
    guests: 'GUESTS',
    survived: 'SHIFTS SURVIVED',
    best: 'BEST',
    bestVal: '0 MISTAKES',
    again: 'PLAY AGAIN',
    toTitle: 'TITLE'
  },

  guests: [
    {
      id: 'g1', time: '01:12', scene: 'guest1_trench_anomaly', kind: 'anomaly', cctv: 'empty',
      name: 'Arthur Cole',
      look: 'M · 50s · wet beige trench coat · gray hair',
      line: '"Room 204... I booked it this afternoon."',
      react: 'The shutter hits the floor. In the mirror, the grin is already gone.',
      title: 'YOU LET IT IN',
      reason: 'The reflection was grinning while the guest stood with his back turned.',
      evidence: [{ src: 'assets/evidence/ev_g1_mirror.webp', tag: 'MIRROR · 01:12' }]
    },
    {
      id: 'g2', time: '01:48', scene: 'guest2_woman_normal', kind: 'normal', cctv: 'empty',
      name: 'Hannah Miller',
      look: 'F · 20s · black umbrella · red scarf',
      line: '"Room 204, please. God, it\'s really coming down."',
      react: 'She bows her head and climbs the stairs to 204.',
      title: 'WRONG SHUTTER',
      reason: 'Her reflection matched her exactly. She was a real guest.',
      evidence: [{ src: 'assets/evidence/ev_g2_mirror.webp', tag: 'MIRROR · 01:48' }]
    },
    {
      id: 'g3', time: '02:15', scene: 'guest3_delivery_anomaly', kind: 'anomaly', cctv: 'empty',
      name: 'Daniel Brooks',
      look: 'M · 40s · black raincoat · gray suitcase',
      line: '"Delivery. For room 204."',
      react: 'A box drops in the corridor. Something drags itself away.',
      title: 'YOU LET IT IN',
      reason: 'The 02:15 booking is Daniel Brooks — 40s, black raincoat. At the window stood a courier in a cap — and in the mirror, the face was pale, grinning, with wide staring eyes.',
      evidence: [
        { src: 'assets/evidence/ev_g3_mirror.webp', tag: 'MIRROR · 02:15' },
        { ledgerRow: 2, tag: 'REGISTER · 02:15' }
      ]
    },
    {
      id: 'g4', time: '02:44', scene: 'guest4_elder_normal', kind: 'normal', cctv: 'empty',
      name: 'Walter Hayes',
      look: 'M · 70s · round glasses · beige cardigan · brown bag',
      line: '"Is this... room 204? Sorry, it\'s so late."',
      react: 'The old man shifts the bag in his hand and heads for 204.',
      title: 'WRONG SHUTTER',
      reason: 'The reflection was the old man\'s own back. He was a real guest.',
      evidence: [{ src: 'assets/evidence/ev_g4_mirror.webp', tag: 'MIRROR · 02:44' }]
    },
    {
      id: 'g5', time: '03:00', scene: 'guest5_hoodie_anomaly', kind: 'anomaly', cctv: 'anomaly',
      name: 'Ethan Ward',
      look: 'M · 20s · gray hoodie · black backpack',
      line: '"Room 204! I\'m soaked through, would you hurry?"',
      react: 'The shutter slams. Behind it, something scrapes the glass.',
      title: 'YOU LET IT IN',
      reason: 'His neck was twisted backward in the mirror, one hand reaching out toward the glass. And on the CCTV, two figures stood at the end of the hall.',
      evidence: [
        { src: 'assets/evidence/ev_g5_mirror.webp', tag: 'MIRROR · 03:00' },
        { src: 'assets/evidence/ev_g5_cctv.webp', tag: 'CCTV · 3 SEC AGO' }
      ]
    },
    {
      id: 'g6', time: '03:27', scene: 'guest6_late_twist', kind: 'anomaly', cctv: 'empty',
      name: 'NO RESERVATION',
      look: '',
      line: '"It\'s me. Room 204. ...Shift change, right?"',
      react: 'Behind the shutter, my own voice says: "...It\'s time to switch."',
      title: 'YOU LET IT IN',
      reason: 'The mirror showed nobody at all — and there is no 03:27 booking in the register. The man was you.',
      evidence: [
        { src: 'assets/evidence/ev_g6_mirror.webp', tag: 'MIRROR · 03:27' },
        { ledgerEnd: true, tag: 'REGISTER · 03:27' }
      ]
    }
  ]
};

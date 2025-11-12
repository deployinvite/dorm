// mock-server.js
const express = require('express')
const app = express()

app.get('/students', (_req, res) => {
  res.json({
    items: [
      {
        studentId: 'S1',
        name: '테스트',
        studentNo: '2024001',
        room: '301호',
        cardUid: 'ABCD1234',
        enrollStatus: 'ENROLLED',
        presence: 'ENTERED',
        lastSeenIso: new Date().toISOString()
      }
    ],
    count: 1
  })
})

app.listen(8080, () => console.log('Mock API → http://localhost:8080/students'))

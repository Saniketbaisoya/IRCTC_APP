const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

let orders = [];

app.post('/api/orders', (req, res) => {
    const newOrder = { ...req.body, id: `ORD-${Date.now()}`, status: 'PENDING' };
    orders.push(newOrder);
    res.json(newOrder);
});

app.listen(4454, () => console.log('Backend running on http://localhost:5000'));
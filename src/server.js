const express = require('express');
const app = express();
const port = 3000;

app.use(express.json());

const seats = {
    '1': { status: 'available', lockedUntil: null, lockedBy: null },
    '2': { status: 'available', lockedUntil: null, lockedBy: null },
    '3': { status: 'available', lockedUntil: null, lockedBy: null },
    '4': { status: 'available', lockedUntil: null, lockedBy: null },
    '5': { status: 'available', lockedUntil: null, lockedBy: null },
    '6': { status: 'available', lockedUntil: null, lockedBy: null }
};

const LOCK_DURATION_MS = 60000;

setInterval(() => {
    const now = Date.now();
    for (const seatId in seats) {
        const seat = seats[seatId];
        if (seat.status === 'locked' && seat.lockedUntil && seat.lockedUntil < now) {
            console.log(`[CLEANUP] Lock expired for seat ${seatId}`);
            seat.status = 'available';
            seat.lockedUntil = null;
            seat.lockedBy = null;
        }
    }
}, 5000);

function isLocked(seat) {
    return seat.status === 'locked' && seat.lockedUntil > Date.now();
}

function generateLockerId() {
    return `user_${Math.floor(Math.random() * 1000)}`;
}

app.get('/seats', (req, res) => {
    const currentSeats = {};
    for (const id in seats) {
        const seat = seats[id];
        currentSeats[id] = {
            status: isLocked(seat) ? 'locked' : seat.status,
        };
    }
    res.json(currentSeats);
});

app.post('/lock/:seatId', (req, res) => {
    const seatId = req.params.seatId;
    const seat = seats[seatId];

    if (!seat) {
        return res.status(404).json({ message: `Seat ${seatId} not found.` });
    }

    if (seat.status === 'booked') {
        return res.status(400).json({ message: `Seat ${seatId} is already booked.` });
    }

    if (isLocked(seat)) {
        return res.status(409).json({ message: `Seat ${seatId} is temporarily locked by ${seat.lockedBy}.` });
    }

    const lockedBy = generateLockerId();
    seat.status = 'locked';
    seat.lockedUntil = Date.now() + LOCK_DURATION_MS;
    seat.lockedBy = lockedBy;

    res.status(200).json({
        message: `Seat ${seatId} locked successfully. Confirm within ${LOCK_DURATION_MS / 1000} seconds.`,
        lockerId: lockedBy
    });
});

app.post('/confirm/:seatId', (req, res) => {
    const seatId = req.params.seatId;
    const { lockerId } = req.body;

    const seat = seats[seatId];

    if (!seat) {
        return res.status(404).json({ message: `Seat ${seatId} not found.` });
    }

    if (seat.status === 'booked') {
        return res.status(400).json({ message: `Seat ${seatId} is already booked.` });
    }

    if (!isLocked(seat)) {
        return res.status(400).json({ message: `Seat ${seatId} is not locked and cannot be booked.` });
    }

    if (seat.lockedBy !== lockerId) {
        return res.status(401).json({ message: `Invalid or expired lock for seat ${seatId}.` });
    }

    seat.status = 'booked';
    seat.lockedUntil = null;
    seat.lockedBy = null;

    res.status(200).json({ message: `Seat ${seatId} booked successfully!` });
});

app.post('/unlock/:seatId', (req, res) => {
    const seatId = req.params.seatId;
    const { lockerId } = req.body;
    const seat = seats[seatId];

    if (!seat || seat.status !== 'locked' || seat.lockedBy !== lockerId) {
        return res.status(400).json({ message: `Seat ${seatId} is not locked by this user.` });
    }

    seat.status = 'available';
    seat.lockedUntil = null;
    seat.lockedBy = null;

    res.status(200).json({ message: `Lock on Seat ${seatId} released.` });
});

app.listen(port, () => {
    console.log(`Ticket Booking System running at http://localhost:${port}`);
});
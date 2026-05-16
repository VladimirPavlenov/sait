const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');

const {
    hashPassword,
    comparePassword,
    generateToken,
    verifyToken
} = require('./auth');

const {
    db,

    getDocuments,
    updateDocument,
    createDocument,
    deleteDocument,

    saveDocumentHistory,
    getDocumentHistory,

    createComment,
    getComments,

    addFavorite,
    removeFavorite,
    getFavorites

} = require('./db');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: { origin: '*' }
});

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..')));

let onlineUsers = [];

let activeDocuments = {};


// -------------------- AUTH MIDDLEWARE --------------------

function authMiddleware(req, res, next) {

    const header = req.headers.authorization;

    if (!header) return res.sendStatus(401);

    const token = header.split(' ')[1];

    try {
        req.user = verifyToken(token);
        next();
    } catch {
        res.sendStatus(403);
    }
}


// -------------------- HTTP API --------------------

app.get('/api/documents', authMiddleware, (req, res) => {

    db.all('SELECT * FROM documents', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.get(
    '/api/documents/:id',
    authMiddleware,
    (req, res) => {

        db.get(
            `
            SELECT *
            FROM documents
            WHERE id = ?
            `,
            [req.params.id],

            (err, row) => {

                if (err) {
                    return res
                        .status(500)
                        .json({ error: err.message });
                }

                res.json(row);
            }
        );
    }
);

app.post('/api/register', async (req, res) => {

    const { username, password } = req.body;

    const hashed = await hashPassword(password);

    db.run(
        'INSERT INTO users (username, password) VALUES (?, ?)',
        [username, hashed],
        function (err) {

            if (err) {
                return res.status(400).json({ error: 'User exists' });
            }

            res.json({ message: 'User created' });
        }
    );
});

app.post('/api/login', (req, res) => {

    const { username, password } = req.body;

    db.get(
        'SELECT * FROM users WHERE username = ?',
        [username],
        async (err, user) => {

            if (!user) {
                return res.status(400).json({ error: 'User not found' });
            }

            const valid = await comparePassword(password, user.password);

            if (!valid) {
                return res.status(400).json({ error: 'Wrong password' });
            }

            const token = generateToken(user);

            res.json({
                token,
                user: {
                    id: user.id,
                    username: user.username,
                    role: user.role
                }
            });
        }
    );
});

app.get(
    '/api/documents/:id/history',
    authMiddleware,
    (req, res) => {

        const documentId = req.params.id;

        getDocumentHistory(documentId, (history) => {
            res.json(history);
        });
    }
);

app.get(
    '/api/favorites',
    authMiddleware,
    (req, res) => {

        getFavorites(req.user.id, (docs) => {
            res.json(docs);
        });
    }
);

app.post(
    '/api/favorites/:id',
    authMiddleware,
    (req, res) => {

        addFavorite(
            req.user.id,
            req.params.id
        );

        res.json({ success: true });
    }
);

app.delete(
    '/api/favorites/:id',
    authMiddleware,
    (req, res) => {

        removeFavorite(
            req.user.id,
            req.params.id
        );

        res.json({ success: true });
    }
);
// -------------------- SOCKET.IO --------------------

io.on('connection', (socket) => {

    console.log('Пользователь подключился:', socket.id);

    socket.user = null;

    onlineUsers.push({
        id: socket.id,
        user: null
    });

    io.emit('users:update', onlineUsers);

    // документы
    getDocuments((docs) => {
        socket.emit('documents:list', docs);
    });


    // AUTH
    socket.on('auth', (token) => {

        try {
            const user = verifyToken(token);

            socket.user = user;

            const entry = onlineUsers.find(u => u.id === socket.id);
            if (entry) entry.user = user;

            io.emit('users:update', onlineUsers);

            console.log('Auth user:', user.username);

        } catch {
            socket.disconnect();
        }
    });

    socket.on('document:join', (documentId) => {

        if (!socket.user) return;

        socket.documentId = documentId;

        if (!activeDocuments[documentId]) {
            activeDocuments[documentId] = [];
        }

        const alreadyExists =
            activeDocuments[documentId]
            .find(u => u.id === socket.user.id);

        if (!alreadyExists) {

            activeDocuments[documentId].push({
                id: socket.user.id,
                username: socket.user.username
            });
        }

        io.emit(
            'document:users',
            {
                documentId,
                users: activeDocuments[documentId]
            }
        );
    });

    socket.on('document:typing', (data) => {

        if (!socket.user) return;

        socket.broadcast.emit(
            'document:typing',
            {
                documentId: data.documentId,
                username: socket.user.username
            }
        );
    });

    // UPDATE DOCUMENT
    socket.on('document:update', (updatedDocument) => {

        if (!socket.user) return;

        if (socket.user.role === 'viewer') return;

        updateDocument(
            updatedDocument.id,
            updatedDocument.content
        );

        saveDocumentHistory(
            updatedDocument.id,
            socket.user,
            updatedDocument.content
        );

        socket.broadcast.emit(
            'document:receive',
            updatedDocument
        );
    });


    // CREATE DOCUMENT
    socket.on('document:create', (title, callback) => {

        if (!socket.user) {
            return socket.emit('error', 'Unauthorized');
        }

        if (socket.user.role === 'viewer') {
            return socket.emit('error', 'No permission');
        }

        createDocument(title, socket.user, (id) => {

            callback({
                id,
                title,
                content: ''
            });

            io.emit('documents:refresh');
        });
    });

    // получить комментарии
    socket.on('comments:get', (documentId) => {

        getComments(documentId, (comments) => {

            socket.emit(
                'comments:list',
                comments
            );
        });
    });


    // создать комментарий
    socket.on('comment:create', (data) => {

        if (!socket.user) return;

        createComment(
            data.documentId,
            socket.user.username,
            data.message
        );

        io.emit('comments:update');
    });

    // Delete
    socket.on('document:delete', (documentId) => {

        if (!socket.user) return;

        db.get(
            `
            SELECT *
            FROM documents
            WHERE id = ?
            `,
            [documentId],
            (err, doc) => {

                if (!doc) return;

                const isOwner =
                    doc.created_by === socket.user.id;

                const isAdmin =
                    socket.user.role === 'admin';

                if (!isOwner && !isAdmin) {
                    return;
                }

                deleteDocument(documentId);

                io.emit('documents:refresh');
            }
        );
    });

    // DISCONNECT
    socket.on('disconnect', () => {

        console.log('Пользователь отключился:', socket.id);

        onlineUsers = onlineUsers.filter(
            u => u.id !== socket.id
        );

        if (socket.documentId && activeDocuments[socket.documentId]) {

            activeDocuments[socket.documentId] =
                activeDocuments[socket.documentId]
                .filter(u => u.id !== socket.user?.id);

            io.emit(
                'document:users',
                {
                    documentId: socket.documentId,
                    users: activeDocuments[socket.documentId]
                }
            );
        }

        io.emit('users:update', onlineUsers);
    });
});

// -------------------- ADMIN API --------------------

// получить всех пользователей
app.get(
    '/api/admin/users',
    authMiddleware,
    (req, res) => {

        if (req.user.role !== 'admin') {
            return res.sendStatus(403);
        }

        db.all(
            `
            SELECT
                id,
                username,
                role
            FROM users
            `,
            [],
            (err, rows) => {

                if (err) {
                    return res
                        .status(500)
                        .json({ error: err.message });
                }

                res.json(rows);
            }
        );
    }
);


// изменение роли
app.put(
    '/api/admin/users/:id/role',
    authMiddleware,
    (req, res) => {

        if (req.user.role !== 'admin') {
            return res.sendStatus(403);
        }

        const userId = req.params.id;

        const { role } = req.body;

        db.run(
            `
            UPDATE users
            SET role = ?
            WHERE id = ?
            `,
            [role, userId],

            function (err) {

                if (err) {
                    return res
                        .status(500)
                        .json({ error: err.message });
                }

                res.json({
                    success: true
                });
            }
        );
    }
);


// удалить пользователя
app.delete(
    '/api/admin/users/:id',
    authMiddleware,
    (req, res) => {

        if (req.user.role !== 'admin') {
            return res.sendStatus(403);
        }

        const userId = req.params.id;

        db.run(
            `
            DELETE FROM users
            WHERE id = ?
            `,
            [userId],

            function (err) {

                if (err) {
                    return res
                        .status(500)
                        .json({ error: err.message });
                }

                res.json({
                    success: true
                });
            }
        );
    }
);

// START
server.listen(3000, () => {
    console.log('Server started on port 3000');
});
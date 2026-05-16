const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(
    path.join(__dirname, '../database/app.db'),
    (err) => {

        if (err) {
            console.error(err.message);
        } else {
            console.log('Connected to SQLite database');
        }
    }
);

db.serialize(() => {

    db.run('PRAGMA journal_mode = WAL');

    // DOCUMENTS
    db.run(`
        CREATE TABLE IF NOT EXISTS documents (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT,
            content TEXT,
            created_by INTEGER,
            creator_name TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // USERS
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE,
            password TEXT,
            role TEXT DEFAULT 'user'
        )
    `);

    // HISTORY
    db.run(`
        CREATE TABLE IF NOT EXISTS document_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            document_id INTEGER,
            user_id INTEGER,
            username TEXT,
            content TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // COMMENTS
    db.run(`
        CREATE TABLE IF NOT EXISTS comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            document_id INTEGER,
            username TEXT,
            message TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // FAVORITES
    db.run(`
        CREATE TABLE IF NOT EXISTS favorites (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            document_id INTEGER
        )
    `);

    db.run(`
        CREATE UNIQUE INDEX IF NOT EXISTS
        idx_favorites_unique
        ON favorites(user_id, document_id)
    `);
});


// ---------------- DOCUMENTS ----------------

function getDocuments(callback) {

    db.all(
        `
        SELECT *
        FROM documents
        ORDER BY created_at DESC
        `,
        [],
        (err, rows) => {
            callback(rows);
        }
    );
}

function updateDocument(id, content) {

    db.run(
        `
        UPDATE documents
        SET content = ?
        WHERE id = ?
        `,
        [content, id]
    );
}

function createDocument(title, user, callback) {

    db.run(
        `
        INSERT INTO documents
        (
            title,
            content,
            created_by,
            creator_name
        )
        VALUES (?, ?, ?, ?)
        `,
        [
            title,
            '',
            user.id,
            user.username
        ],
        function () {
            callback(this.lastID);
        }
    );
}

// ---------------- HISTORY ----------------

function saveDocumentHistory(
    documentId,
    user,
    content
) {

    db.run(
        `
        INSERT INTO document_history
        (
            document_id,
            user_id,
            username,
            content
        )
        VALUES (?, ?, ?, ?)
        `,
        [
            documentId,
            user.id,
            user.username,
            content
        ]
    );
}

function getDocumentHistory(
    documentId,
    callback
) {

    db.all(
        `
        SELECT *
        FROM document_history
        WHERE document_id = ?
        ORDER BY created_at DESC
        `,
        [documentId],
        (err, rows) => {
            callback(rows);
        }
    );
}


// Удаление документа
function deleteDocument(documentId) {

    db.run(
        `
        DELETE FROM documents
        WHERE id = ?
        `,
        [documentId]
    );
}


// Комментарии
function createComment(documentId, username, message) {

    db.run(
        `
        INSERT INTO comments
        (
            document_id,
            username,
            message
        )
        VALUES (?, ?, ?)
        `,
        [
            documentId,
            username,
            message
        ]
    );
}

function getComments(documentId, callback) {

    db.all(
        `
        SELECT *
        FROM comments
        WHERE document_id = ?
        ORDER BY created_at DESC
        `,
        [documentId],
        (err, rows) => {

            callback(rows || []);
        }
    );
}


// Избранное
function addFavorite(userId, documentId) {

    db.run(
        `
        INSERT OR IGNORE INTO favorites
        (
            user_id,
            document_id
        )
        VALUES (?, ?)
        `,
        [
            userId,
            documentId
        ]
    );
}

function removeFavorite(userId, documentId) {

    db.run(
        `
        DELETE FROM favorites
        WHERE user_id = ?
        AND document_id = ?
        `,
        [
            userId,
            documentId
        ]
    );
}

function getFavorites(userId, callback) {

    db.all(
        `
        SELECT documents.*
        FROM favorites

        JOIN documents
        ON documents.id = favorites.document_id

        WHERE favorites.user_id = ?
        `,
        [userId],

        (err, rows) => {
            callback(rows || []);
        }
    );
}

module.exports = {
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
};
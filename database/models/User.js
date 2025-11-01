const pool = require('./connection');

class User {
    static async create({ wallet_address, email, username }) {
        const result = await pool.query(
            'INSERT INTO Users (wallet_address, email, username) VALUES ($1, $2, $3) RETURNING *',
            [wallet_address, email, username]
        );
        return result.rows[0];
    }

    static async findByWalletAddress(wallet_address) {
        const result = await pool.query(
            'SELECT * FROM Users WHERE wallet_address = $1',
            [wallet_address]
        );
        return result.rows[0];
    }

    static async findById(user_id) {
        const result = await pool.query(
            'SELECT * FROM Users WHERE user_id = $1',
            [user_id]
        );
        return result.rows[0];
    }

    static async update(user_id, updates) {
        const fields = Object.keys(updates);
        const values = Object.values(updates);

        const setClause = fields.map((field, index) =>
            `${field} = $${index + 2}`
        ).join(', ');

        const result = await pool.query(
            `UPDATE Users SET ${setClause} WHERE user_id = $1 RETURNING *`,
            [user_id, ...values]
        );
        return result.rows[0];
    }
}

module.exports = User;

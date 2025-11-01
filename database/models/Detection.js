const pool = require('../connection');

class Detection {
    static async create({
        filename,
        original_image_path,
        processed_image_path,
        detected_organisms,
        status,
        user_id,
        analysis_parameters
    }) {
        const result = await pool.query(
            `INSERT INTO Detection
             (filename, original_image_path, processed_image_path, detected_organisms,
              status, user_id, analysis_parameters)
             VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
            [filename, original_image_path, processed_image_path, detected_organisms,
             status, user_id, analysis_parameters]
        );
        return result.rows[0];
    }

    static async findById(detection_id) {
        const result = await pool.query(
            'SELECT * FROM Detection WHERE detection_id = $1',
            [detection_id]
        );
        return result.rows[0];
    }

    static async findByUserId(user_id) {
        const result = await pool.query(
            'SELECT * FROM Detection WHERE user_id = $1 ORDER BY timestamp DESC',
            [user_id]
        );
        return result.rows;
    }

    static async findByStatus(status) {
        const result = await pool.query(
            'SELECT * FROM Detection WHERE status = $1 ORDER BY timestamp DESC',
            [status]
        );
        return result.rows;
    }

    static async updateStatus(detection_id, status) {
        const result = await pool.query(
            'UPDATE Detection SET status = $1 WHERE detection_id = $2 RETURNING *',
            [status, detection_id]
        );
        return result.rows[0];
    }

    static async updateResult(detection_id, processed_image_path, detected_organisms) {
        const result = await pool.query(
            `UPDATE Detection
             SET processed_image_path = $1, detected_organisms = $2, status = 'completed'
             WHERE detection_id = $3 RETURNING *`,
            [processed_image_path, detected_organisms, detection_id]
        );
        return result.rows[0];
    }

    static async getAll() {
        const result = await pool.query(
            'SELECT * FROM Detection ORDER BY timestamp DESC'
        );
        return result.rows;
    }
}

module.exports = Detection;

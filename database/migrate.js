const fs = require('fs');
const path = require('path');
const pool = require('./connection');

async function runMigrations() {
    const migrationsDir = path.join(__dirname, '..', 'migrations');
    const client = await pool.connect();

    try {
        // Create migrations table if it doesn't exist
        await client.query(`
            CREATE TABLE IF NOT EXISTS schema_migrations (
                migration_id VARCHAR(255) PRIMARY KEY,
                executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Get list of migration files
        const migrationFiles = fs.readdirSync(migrationsDir)
            .filter(file => file.endsWith('.sql'))
            .sort();

        console.log('Running database migrations...');

        for (const file of migrationFiles) {
            const migrationId = file.replace('.sql', '');

            // Check if migration already ran
            const result = await client.query(
                'SELECT migration_id FROM schema_migrations WHERE migration_id = $1',
                [migrationId]
            );

            if (result.rows.length > 0) {
                console.log(`Skipping migration ${migrationId} (already executed)`);
                continue;
            }

            console.log(`Running migration: ${migrationId}`);

            // Read and execute migration file
            const migrationSQL = fs.readFileSync(path.join(migrationsDir, file), 'utf8');

            await client.query('BEGIN');
            await client.query(migrationSQL);
            await client.query(
                'INSERT INTO schema_migrations (migration_id) VALUES ($1)',
                [migrationId]
            );
            await client.query('COMMIT');

            console.log(`✓ Migration ${migrationId} completed`);
        }

        console.log('All migrations completed successfully!');

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Migration failed:', error);
        throw error;
    } finally {
        client.release();
    }
}

// Run migrations if this file is executed directly
if (require.main === module) {
    runMigrations()
        .then(() => {
            console.log('Database setup complete!');
            process.exit(0);
        })
        .catch((error) => {
            console.error('Database setup failed:', error);
            process.exit(1);
        })
        .finally(() => {
            pool.end();
        });
}

module.exports = { runMigrations };

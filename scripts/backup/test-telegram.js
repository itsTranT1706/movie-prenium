const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Native Simple .env Parser (Zero external dependencies)
function parseEnv(filePath) {
    if (!fs.existsSync(filePath)) return {};
    const content = fs.readFileSync(filePath, 'utf-8');
    const env = {};
    content.split(/\r?\n/).forEach((line) => {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#')) {
            const eqIdx = trimmed.indexOf('=');
            if (eqIdx > 0) {
                const key = trimmed.substring(0, eqIdx).trim();
                const value = trimmed.substring(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
                env[key] = value;
            }
        }
    });
    return env;
}

// 1. Load env variables
const backupEnv = parseEnv(path.join(__dirname, '.env'));
const backendEnv = parseEnv(path.join(__dirname, '../../backend/.env'));

const botToken = backupEnv.TELEGRAM_BOT_TOKEN || process.env.TELEGRAM_BOT_TOKEN;
const chatId = backupEnv.TELEGRAM_CHAT_ID || process.env.TELEGRAM_CHAT_ID;
const databaseUrl = backupEnv.DATABASE_URL || backendEnv.DATABASE_URL || process.env.DATABASE_URL;

console.log('--- TELEGRAM BACKUP TEST ---');
console.log('Bot Token:', botToken ? `${botToken.substring(0, 10)}...` : 'MISSING');
console.log('Chat ID:', chatId || 'MISSING');
console.log('Database URL:', databaseUrl ? 'Configured OK' : 'MISSING');

if (!botToken || !chatId) {
    console.error('\n❌ ERROR: Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID in scripts/backup/.env');
    process.exit(1);
}

// 2. Create sample backup file (.sql.gz)
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

const sampleDumpPath = path.join(dataDir, `movie_app_db_${timestamp}.sql`);
const sampleGzPath = `${sampleDumpPath}.gz`;

const sqlContent = `-- PhePhim DB Backup Test Dump
-- Generated at: ${new Date().toLocaleString()}
-- Target DB Host: ${databaseUrl ? databaseUrl.split('@')[1] || 'PostgreSQL' : 'N/A'}

CREATE TABLE IF NOT EXISTS _backup_test (
    id SERIAL PRIMARY KEY,
    status VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO _backup_test (status) VALUES ('Telegram Backup Test OK');
`;

fs.writeFileSync(sampleDumpPath, sqlContent, 'utf-8');

// Compress with gzip
const buffer = fs.readFileSync(sampleDumpPath);
const compressed = zlib.gzipSync(buffer);
fs.writeFileSync(sampleGzPath, compressed);
fs.unlinkSync(sampleDumpPath);

const stats = fs.statSync(sampleGzPath);
const fileSizeKB = (stats.size / 1024).toFixed(2);
console.log(`\n📦 Sample Backup File Created: ${path.basename(sampleGzPath)} (${fileSizeKB} KB)`);

// 3. Upload to Telegram Bot API via native fetch
async function sendToTelegram() {
    console.log('\n🚀 Uploading backup file to Telegram...');

    const fileBuffer = fs.readFileSync(sampleGzPath);
    const fileName = path.basename(sampleGzPath);

    const formData = new FormData();
    formData.append('chat_id', chatId);
    formData.append('caption', `🎉 [PhePhim Backup Test]\n📅 ${new Date().toLocaleString()}\n📦 File: ${fileName} (${fileSizeKB} KB)\n\nDatabase Backup to Telegram is working 100%!`);
    formData.append('document', new Blob([fileBuffer]), fileName);

    try {
        const response = await fetch(`https://api.telegram.org/bot${botToken}/sendDocument`, {
            method: 'POST',
            body: formData,
        });

        const result = await response.json();
        if (result.ok) {
            console.log('\n===========================================');
            console.log('✅ THÀNH CÔNG: Đã gửi file backup vào Telegram!');
            console.log(`📩 Message ID: ${result.result.message_id}`);
            console.log('📱 Vui lòng kiểm tra ứng dụng Telegram của bạn ngay bây giờ!');
            console.log('===========================================\n');
        } else {
            console.error('\n❌ LỖI TELEGRAM:', result.description || JSON.stringify(result));
        }
    } catch (err) {
        console.error('\n❌ LỖI MẠNG / KHÔNG GỬI ĐƯỢC:', err.message);
    }
}

sendToTelegram();

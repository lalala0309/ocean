const fs = require("fs");
const mysql = require("mysql2/promise");

async function run() {
const connection = await mysql.createConnection({
host: "localhost",
user: "root",
password: "123456",
database: "area_db"
});

try {
    console.log("Connected MySQL!");

    await connection.beginTransaction();

    // Đọc dữ liệu
    const provinceData = JSON.parse(
        fs.readFileSync("./tinh.json", "utf8")
    );

    const communeData = JSON.parse(
        fs.readFileSync("./xa.json", "utf8")
    );

    // Import provinces
    const provinceSql = `
        INSERT INTO provinces
        (
            code,
            name,
            administrative_level,
            decree
        )
        VALUES (?, ?, ?, ?)
    `;

    for (const province of provinceData.provinces) {
        await connection.execute(provinceSql, [
            province.code,
            province.name,
            province.administrativeLevel,
            province.decree || null
        ]);
    }

    console.log(
        `Imported ${provinceData.provinces.length} provinces`
    );

    // Import communes
    const communeSql = `
        INSERT INTO communes
        (
            code,
            name,
            administrative_level,
            province_code,
            decree
        )
        VALUES (?, ?, ?, ?, ?)
    `;

    for (const commune of communeData.communes) {
        await connection.execute(communeSql, [
            commune.code,
            commune.name,
            commune.administrativeLevel,
            commune.provinceCode,
            commune.decree || null
        ]);
    }

    console.log(
        `Imported ${communeData.communes.length} communes`
    );

    await connection.commit();

    console.log("DONE ALL IMPORT!");
} catch (error) {
    await connection.rollback();
    console.error("IMPORT ERROR:", error);
} finally {
    await connection.end();
}

}

run();

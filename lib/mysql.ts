import mysql from "mysql2/promise";
import type { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";

type GlobalMysql = typeof globalThis & { __eastDrugstorePool?: Pool };

function mysqlConfig() {
  return {
    host: process.env.MYSQL_HOST || "127.0.0.1",
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD || "",
    database: process.env.MYSQL_DATABASE || "east_drugstore",
    waitForConnections: true,
    connectionLimit: 10,
    namedPlaceholders: false,
    dateStrings: true,
  };
}

export function getMysqlPool() {
  const g = globalThis as GlobalMysql;
  if (!g.__eastDrugstorePool) {
    g.__eastDrugstorePool = mysql.createPool(mysqlConfig());
  }
  return g.__eastDrugstorePool;
}

export async function mysqlQuery<T extends RowDataPacket[]>(
  sql: string,
  params: unknown[] = [],
) {
  const [rows] = await getMysqlPool().query<T>(sql, params);
  return rows;
}

export async function mysqlExecute(sql: string, params: unknown[] = []) {
  const [result] = await getMysqlPool().execute<ResultSetHeader>(sql, params);
  return result;
}

export async function withMysqlTransaction<T>(
  work: (conn: PoolConnection) => Promise<T>,
): Promise<T> {
  const conn = await getMysqlPool().getConnection();
  try {
    await conn.beginTransaction();
    const value = await work(conn);
    await conn.commit();
    return value;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

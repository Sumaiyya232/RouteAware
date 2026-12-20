
import os
import mysql.connector
from dotenv import load_dotenv

load_dotenv()

connection = mysql.connector.connect(
    host=os.getenv("TIDB_HOST"),
    port=int(os.getenv("TIDB_PORT")),
    user=os.getenv("TIDB_USER"),
    password=os.getenv("TIDB_PASSWORD"),
    database=os.getenv("TIDB_DATABASE"),
    ssl_ca="/etc/ssl/cert.pem",
    ssl_verify_cert=True
)

if connection.is_connected():
    print("Successfully connected to RouteAware TiDB!")

    cursor = connection.cursor()
    cursor.execute("SELECT DATABASE()")
    print("Current database:", cursor.fetchone()[0])

    cursor.close()
    connection.close()

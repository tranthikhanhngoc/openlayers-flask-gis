import psycopg2

DB_HOST = "localhost"
DB_NAME = "b2204951"
DB_USER = "postgres"
DB_PASS = "Ttkn@8104"

def get_conn():
    return psycopg2.connect(
        dbname=DB_NAME,
        user=DB_USER,
        password=DB_PASS,
        host=DB_HOST
    )


import re
from flask import render_template, request, redirect, url_for, session, flash, make_response
from conn import get_conn
import psycopg2.extras
from werkzeug.security import generate_password_hash, check_password_hash
import json
import logging

# Cấu hình logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def handle_login():
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('pwd')
        remember = request.form.get('remember')

        logger.info(f"[FORM INPUT] Username: {username}, Password: {password}, Remember: {remember}")

        # Kiểm tra đầu vào
        if not username or not password:
            flash("Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu", "error")
            return render_template("login.html")
        if not re.match(r'^[A-Za-z0-9]{4,20}$', username):
            flash("Tên đăng nhập phải từ 4-20 ký tự, chỉ gồm chữ và số", "error")
            return render_template("login.html")
        if len(password) < 6:
            flash("Mật khẩu phải ít nhất 6 ký tự", "error")
            return render_template("login.html")

        conn = get_conn()
        cursor = conn.cursor(cursor_factory=psycopg2.extras.DictCursor)

        try:
            cursor.execute('SELECT * FROM users WHERE username = %s', (username,))
            account = cursor.fetchone()
            logger.info(f"[DB QUERY RESULT] Account: {dict(account) if account else 'None'}")

            if account and check_password_hash(account['password'], password):
                session['loggedin'] = True
                session['id'] = account['id']
                session['username'] = account['username']
                session['fullname'] = account['fullname']
                session['email'] = account['email']

                flash("Đăng nhập thành công", "success")

                resp = make_response(redirect(url_for('home')))
                if remember:
                    accounts_cookie = request.cookies.get('accounts')
                    accounts = json.loads(accounts_cookie) if accounts_cookie else []
                    if not any(acc['username'] == account['username'] for acc in accounts):
                        accounts.append({'username': account['username'], 'avatar': '/static/css/data/avatar.jpg'})
                    resp.set_cookie('accounts', json.dumps(accounts), max_age=60 * 60 * 24 * 30)
                    logger.info(f"[UPDATED COOKIE SET] accounts: {accounts}")

                logger.info(f"Đăng nhập thành công cho: {username}")
                return resp
            else:
                flash("Tên đăng nhập hoặc mật khẩu không đúng", "error")
                logger.info(f"Sai thông tin đăng nhập: {username}")

        except psycopg2.Error as e:
            flash("Có lỗi xảy ra khi kết nối đến cơ sở dữ liệu", "error")
            logger.error(f"[EXCEPTION] Login error: {e}")
        finally:
            cursor.close()
            conn.close()
            logger.info("🔚 [DB CONNECTION CLOSED]")

    return render_template("login.html")

def handle_signup():
    if request.method == 'POST':
        fullname = request.form.get('fullname')
        username = request.form.get('username')
        email = request.form.get('email')
        password = request.form.get('pwd')
        repassword = request.form.get('repwd')

        if not all([fullname, username, email, password, repassword]):
            flash("Vui lòng điền đầy đủ thông tin", "error")
            return render_template("signup.html")

        if not re.match(r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$', email):
            flash("Email không hợp lệ", "error")
        elif not re.match(r'^[A-Za-z][A-Za-z0-9]{3,19}$', username):
            flash("Tên đăng nhập phải bắt đầu bằng chữ cái, từ 4-20 ký tự", "error")
        elif len(password) < 6 or password != repassword:
            flash("Mật khẩu phải có ít nhất 6 ký tự và khớp với xác nhận", "error")
        elif not re.match(r'^[A-Za-z\s]+$', fullname):
            flash("Họ tên chỉ được chứa chữ cái và khoảng trắng", "error")
        else:
            conn = get_conn()
            cursor = conn.cursor(cursor_factory=psycopg2.extras.DictCursor)

            try:
                cursor.execute('SELECT * FROM users WHERE username = %s OR email = %s', (username, email))
                if cursor.fetchone():
                    flash("Tên đăng nhập hoặc email đã tồn tại", "error")
                else:
                    hashed_password = generate_password_hash(password)
                    cursor.execute(
                        "INSERT INTO users (fullname, username, password, email) VALUES (%s, %s, %s, %s)",
                        (fullname, username, hashed_password, email)
                    )
                    conn.commit()
                    flash("Đăng ký thành công. Vui lòng đăng nhập", "success")
                    return redirect(url_for('login'))

            except psycopg2.Error as e:
                flash("Có lỗi xảy ra khi đăng ký", "error")
                logger.error(f"Signup error: {e}")
            finally:
                cursor.close()
                conn.close()
                logger.info("[DB CONNECTION CLOSED]")

    return render_template("signup.html")
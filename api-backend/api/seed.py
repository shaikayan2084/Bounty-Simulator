from database import db
from models import User, Challenge
from auth import hash_password


def seed_all():
    if User.query.filter_by(username="admin").first():
        return

    db.session.add(User(username="admin", email="admin@bugbounty.com",
                   password_hash=hash_password("admin123"), xp=9999, rank="Elite Hacker"))

    challenges = [
        Challenge(name="SQL Injection Login Bypass", company="Secure Bank", category="sql_injection", difficulty="Easy",
                  description="Try to bypass the login form at Secure Bank. The login query is vulnerable to SQL injection. Enter the flag that appears after successful login bypass.",
                  xp_reward=50, flag="FLAG{sql_injection_master}",
                  hint1="Try entering a single quote (') in the username field",
                  hint2="Use: ' OR '1'='1 as username",
                  hint3="The SQL query looks like: SELECT * FROM users WHERE username='$input' AND password='$input'",
                  solution="Enter ' OR '1'='1 in username and anything in password",
                  learning="SQL injection occurs when user input is directly concatenated into SQL queries. Always use parameterized queries.",
                  recon_data='{"robots_txt": "Disallow: /admin", "technologies": ["PHP 7.4", "MySQL 5.7"], "server": "Apache/2.4.41", "hidden_pages": ["/backup", "/admin"], "http_headers": {"Server": "Apache", "X-Powered-By": "PHP/7.4"}}'),
        Challenge(name="Cross-Site Scripting (XSS)", company="SocialNet", category="xss", difficulty="Easy",
                  description="SocialNet's comment section doesn't sanitize user input. Inject JavaScript to trigger an alert and find the hidden flag.",
                  xp_reward=50, flag="FLAG{xss_reflected}",
                  hint1="Try submitting HTML tags in the comment box",
                  hint2="Use: <script>alert('XSS')</script>",
                  hint3="The comment is displayed without any sanitization",
                  solution="Submit <script>alert('XSS')</script> and the flag appears",
                  learning="XSS allows attackers to inject client-side scripts. Always sanitize user input and use Content-Security-Policy headers.",
                  recon_data='{"technologies": ["React", "Node.js"], "server": "nginx/1.18", "hidden_pages": ["/api/comments"], "http_headers": {"X-XSS-Protection": "0", "Content-Type": "text/html"}}'),
        Challenge(name="Insecure Direct Object Reference", company="HealthCare Plus", category="idor", difficulty="Medium",
                  description="Patient records are accessed via /patient?id=X. Try accessing other patients' records to find the flag.",
                  xp_reward=100, flag="FLAG{idor_patient_data}",
                  hint1="The ID parameter is simply incremented",
                  hint2="Try /patient?id=100",
                  hint3="There's no authorization check on the ID parameter",
                  solution="Change the ID to access other patients' data",
                  learning="IDOR occurs when object references are exposed without authorization checks. Always verify user permissions for each resource.",
                  recon_data='{"hidden_pages": ["/patient", "/doctor", "/admin"], "technologies": ["Django", "PostgreSQL"], "server": "Gunicorn"}'),
        Challenge(name="Weak Password Attack", company="CorpNet Systems", category="weak_password", difficulty="Medium",
                  description="An employee named 'john' uses a very common password. Try common passwords to find the flag.",
                  xp_reward=100, flag="FLAG{weak_password_cracked}",
                  hint1="Try the most common passwords (password, 123456, admin)",
                  hint2="The employee john uses the password 'password123'",
                  hint3="This is a dictionary attack simulation",
                  solution="Use username 'john' with password 'password123'",
                  learning="Weak passwords are easily guessed. Enforce password policies requiring length, complexity, and multi-factor authentication.",
                  recon_data='{"users": ["john", "jane", "admin"], "technologies": ["Active Directory", "IIS"], "server": "Windows Server 2022"}'),
        Challenge(name="Hidden Directory Discovery", company="OnlineShop", category="directory_discovery", difficulty="Easy",
                  description="OnlineShop has hidden directories. Use directory brute-forcing to discover the admin panel flag.",
                  xp_reward=50, flag="FLAG{dir_buster_found}",
                  hint1="Common directories: /admin, /backup, /config",
                  hint2="Try /backup - it contains sensitive files",
                  hint3="The flag is in a file called flag.txt in /backup",
                  solution="Navigate to /backup and read flag.txt",
                  learning="Directory discovery helps find hidden resources. Disable directory listing and restrict access to sensitive paths.",
                  recon_data='{"robots_txt": "Disallow: /admin, /backup, /config", "technologies": ["ASP.NET", "IIS"], "hidden_pages_in_robots": ["/admin", "/backup", "/config"]}'),
        Challenge(name="JWT Token Manipulation", company="APIGateway", category="jwt", difficulty="Hard",
                  description="The API uses JWT for authentication. The tokens use 'none' algorithm. Decode and forge a token to access the admin endpoint.",
                  xp_reward=250, flag="FLAG{jwt_forged_admin}",
                  hint1="Decode the JWT at jwt.io to see its contents",
                  hint2="Try changing the algorithm to 'none'",
                  hint3="Change the payload sub to 'admin' with alg: none",
                  solution="Create JWT: header={'alg':'none'}, payload={'sub':'admin'}, signature=''",
                  learning="JWT with 'none' algorithm is a critical vulnerability. Always validate algorithm and enforce a whitelist of allowed algorithms.",
                  recon_data='{"endpoints": ["/api/login", "/api/admin", "/api/data"], "technologies": ["Python", "Flask"]}'),
        Challenge(name="Malicious File Upload", company="CloudStorage Pro", category="file_upload", difficulty="Medium",
                  description="CloudStorage Pro allows file uploads without proper validation. Upload a file that bypasses the extension check to get the flag.",
                  xp_reward=100, flag="FLAG{file_upload_bypass}",
                  hint1="Try uploading a .php file",
                  hint2="What if you double the extension? file.php.jpg",
                  hint3="The server only checks the last extension",
                  solution="Upload a file named shell.php.jpg containing PHP code",
                  learning="File upload vulnerabilities allow attackers to execute code. Validate both extension and content type server-side.",
                  recon_data='{"technologies": ["PHP", "nginx"], "upload_path": "/uploads", "server": "nginx/1.20"}'),
        Challenge(name="Cross-Site Request Forgery", company="EmailService Inc", category="csrf", difficulty="Hard",
                  description="EmailService doesn't have CSRF tokens. Craft a request to change the admin email to prove the vulnerability.",
                  xp_reward=250, flag="FLAG{csrf_email_changed}",
                  hint1="The request to change email is a POST to /api/user/email",
                  hint2="No CSRF token is required",
                  hint3="The form accepts Content-Type: application/x-www-form-urlencoded",
                  solution="Submit a form from another site that POSTs to /api/user/email",
                  learning="CSRF tricks users into executing unwanted actions. Use CSRF tokens, SameSite cookies, and check Origin/Referer headers.",
                  recon_data='{"endpoints": ["/api/user/email", "/api/user/password", "/api/transfer"], "technologies": ["Django", "PostgreSQL"]}'),
    ]

    for ch in challenges:
        if not Challenge.query.filter_by(name=ch.name).first():
            db.session.add(ch)

    db.session.commit()

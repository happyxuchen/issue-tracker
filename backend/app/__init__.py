import os

from flask import Flask
from flask_cors import CORS
from .extensions import db, migrate
from .routes import main


def create_app(test_config=None):
    app = Flask(__name__)
    app.config.from_mapping(
        SECRET_KEY=os.environ.get("SECRET_KEY", "dev-issue-tracker-secret"),
        SQLALCHEMY_DATABASE_URI="sqlite:///issues.db",
        SQLALCHEMY_TRACK_MODIFICATIONS=False,
        SESSION_COOKIE_SAMESITE="Lax",
        SESSION_COOKIE_HTTPONLY=True,
        APP_BASE_URL=os.environ.get("APP_BASE_URL", "http://localhost:5173"),
        MAIL_ENABLED=os.environ.get("MAIL_ENABLED", "false").lower() == "true",
        MAIL_HOST=os.environ.get("MAIL_HOST", "smtp.gmail.com"),
        MAIL_PORT=int(os.environ.get("MAIL_PORT", "587")),
        MAIL_USERNAME=os.environ.get("MAIL_USERNAME", ""),
        MAIL_PASSWORD=os.environ.get("MAIL_PASSWORD", ""),
        MAIL_USE_TLS=os.environ.get("MAIL_USE_TLS", "true").lower() == "true",
        MAIL_FROM=os.environ.get("MAIL_FROM", ""),
        MAIL_DEFAULT_RECIPIENTS=os.environ.get("MAIL_DEFAULT_RECIPIENTS", ""),
    )

    if test_config:
        app.config.update(test_config)

    CORS(
        app,
        supports_credentials=True,
        origins=[
            "http://127.0.0.1:5173",
            "http://localhost:5173",
        ],
    )

    db.init_app(app)
    migrate.init_app(app, db)

    app.register_blueprint(main)

    return app

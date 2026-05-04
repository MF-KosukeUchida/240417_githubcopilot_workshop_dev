from setuptools import setup, find_packages

setup(
    name="pomodoro-timer",
    version="0.1.0",
    description="Pomodoro Timer Web Application",
    packages=find_packages(),
    python_requires=">=3.8",
    install_requires=[
        "Flask>=2.0.0",
        "Flask-SQLAlchemy>=2.5.0",
    ],
    extras_require={
        "dev": [
            "pytest>=7.0.0",
            "pytest-cov>=4.0.0",
        ],
    },
)

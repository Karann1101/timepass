"""
Seed default company + topics for Content Library dev/testing.

Usage: python -m server.scripts.seed_content_master
"""

from server.db.session import SessionLocal
from server.models.company import Company
from server.models.topic import Topic


def main() -> None:
    db = SessionLocal()
    try:
        company = db.query(Company).filter(Company.name == "Default Org").first()
        if not company:
            company = Company(name="Default Org")
            db.add(company)
            db.flush()
        for name in ("Cybersecurity", "Safety", "Field Operations"):
            exists = (
                db.query(Topic)
                .filter(Topic.company_id == company.id, Topic.name == name)
                .first()
            )
            if not exists:
                db.add(Topic(name=name, company_id=company.id))
        db.commit()
        print(f"Seeded company_id={company.id} with topics")
    finally:
        db.close()


if __name__ == "__main__":
    main()

from django.db import migrations

PARENTS = [
    ("plan_days", "plan_id", "plans"),
    ("plan_items", "plan_day_id", "plan_days"),
    ("session_exercises", "session_id", "sessions"),
    ("sets", "session_exercise_id", "session_exercises"),
    ("supplement_logs", "supplement_id", "supplements"),
]


def add(child: str, column: str, parent: str) -> migrations.RunSQL:
    return migrations.RunSQL(
        sql=f"""
            CREATE INDEX {child}_parent ON {child} (user_id, {column});
            ALTER TABLE {child} ADD CONSTRAINT {child}_parent_fk
                FOREIGN KEY (user_id, {column}) REFERENCES {parent} (user_id, id)
                ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;
        """,
        reverse_sql=f"""
            ALTER TABLE {child} DROP CONSTRAINT {child}_parent_fk;
            DROP INDEX {child}_parent;
        """,
    )


class Migration(migrations.Migration):
    dependencies = [("training", "0001_initial")]
    operations = [add(*parent) for parent in PARENTS]

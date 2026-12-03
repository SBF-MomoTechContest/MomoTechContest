"""Transaction-scoped PostgreSQL identity context for a trusted auth boundary.

Use separate DSNs for ingest, user API, analysis, Gold builder and admin reader.
Never let a client choose the role or identity passed to these functions.
"""
from contextlib import contextmanager
from uuid import UUID


@contextmanager
def user_transaction(connection, authenticated_user_id: UUID):
    if not isinstance(authenticated_user_id, UUID):
        raise TypeError("authenticated user ID must be UUID")
    with connection.transaction():
        connection.execute("SELECT set_config('finpath.user_id', %s, true)", (str(authenticated_user_id),))
        yield connection


@contextmanager
def admin_transaction(connection, authenticated_admin_id: UUID):
    if not isinstance(authenticated_admin_id, UUID):
        raise TypeError("authenticated admin ID must be UUID")
    with connection.transaction():
        connection.execute("SELECT set_config('finpath.admin_id', %s, true)", (str(authenticated_admin_id),))
        yield connection

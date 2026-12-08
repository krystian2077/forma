import pytest

from config.settings.base import secret_path


@pytest.mark.parametrize("path", ["admin/", "a" * 20, "x" * 15 + "/", "../" + "a" * 16 + "/"])
def test_the_admin_path_has_to_be_secret(path: str) -> None:
    with pytest.raises(RuntimeError):
        secret_path(path)


def test_a_secret_admin_path() -> None:
    assert secret_path("k7Fq-2mZr9xWb4Ld/") == "k7Fq-2mZr9xWb4Ld/"

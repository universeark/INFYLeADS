import asyncio
import socket
import httpcore
import httpx
import pytest

from app.modules.discovery.service import (
    SSRFPinnedNetworkBackend,
    is_safe_public_url,
    resolve_and_validate_host,
    safe_http_get,
)


def test_ssrf_url_and_ip_matrix(monkeypatch):
    def fake_getaddrinfo(host, port, *args, **kwargs):
        mapping = {
            "pub4.example": [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("93.184.216.34", port))],
            "pub6.example": [(socket.AF_INET6, socket.SOCK_STREAM, 6, "", ("2606:2800:220:1:248:1893:25c8:1946", port, 0, 0))],
            "mixed.example": [
                (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("93.184.216.34", port)),
                (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("10.0.0.5", port)),
            ],
            "priv4.example": [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("192.168.1.10", port))],
            "priv6.example": [(socket.AF_INET6, socket.SOCK_STREAM, 6, "", ("fc00::1", port, 0, 0))],
            "linklocal.example": [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("169.254.169.254", port))],
            "reserved.example": [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("240.0.0.1", port))],
        }
        return mapping.get(host, [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("127.0.0.1", port))])

    monkeypatch.setattr(socket, "getaddrinfo", fake_getaddrinfo)

    assert is_safe_public_url("https://pub4.example/") is True
    assert is_safe_public_url("https://pub6.example/") is True
    assert is_safe_public_url("https://mixed.example/") is False
    assert is_safe_public_url("https://priv4.example/") is False
    assert is_safe_public_url("https://priv6.example/") is False
    assert is_safe_public_url("http://linklocal.example/") is False
    assert is_safe_public_url("http://reserved.example/") is False
    assert is_safe_public_url("http://127.0.0.1/") is False
    assert is_safe_public_url("http://[::1]/") is False
    assert is_safe_public_url("ftp://pub4.example/") is False
    assert is_safe_public_url("not-a-url") is False


def test_ssrf_dns_rebinding_blocked_at_connect_time(monkeypatch):
    calls = {"n": 0}
    connected_hosts = []

    class DummyDelegate(httpcore.AsyncNetworkBackend):
        async def connect_tcp(self, host, port, timeout=None, local_address=None, socket_options=None):
            connected_hosts.append(host)
            raise RuntimeError("connected_to_approved_ip")

    def rebinding_getaddrinfo(host, port, *args, **kwargs):
        calls["n"] += 1
        # 1st resolution returns public IP; 2nd resolution rebinds to 127.0.0.1
        if calls["n"] == 1:
            return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("93.184.216.34", port))]
        return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("127.0.0.1", port))]

    monkeypatch.setattr(socket, "getaddrinfo", rebinding_getaddrinfo)

    async def _run():
        backend = SSRFPinnedNetworkBackend(delegate=DummyDelegate())
        # First call resolves to 93.184.216.34 and pins TCP connect to that IP
        with pytest.raises(RuntimeError, match="connected_to_approved_ip"):
            await backend.connect_tcp("rebind.example", 443)
        assert connected_hosts == ["93.184.216.34"]

        # Subsequent call sees rebound 127.0.0.1 and blocks BEFORE TCP connect
        with pytest.raises(ValueError, match="SSRF"):
            await backend.connect_tcp("rebind.example", 443)

    asyncio.run(_run())


def test_ssrf_redirects_and_chain_limit(monkeypatch):
    def fake_getaddrinfo(host, port, *args, **kwargs):
        if host == "pub.example":
            return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("93.184.216.34", port))]
        return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("127.0.0.1", port))]

    monkeypatch.setattr(socket, "getaddrinfo", fake_getaddrinfo)

    async def redir_to_local(request: httpx.Request) -> httpx.Response:
        return httpx.Response(302, headers={"location": "http://127.0.0.1/admin"})

    async def redir_to_priv(request: httpx.Request) -> httpx.Response:
        return httpx.Response(302, headers={"location": "http://10.0.0.1/secret"})

    async def redir_loop(request: httpx.Request) -> httpx.Response:
        return httpx.Response(302, headers={"location": "https://pub.example/next"})

    async def _run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(redir_to_local)) as c1:
            with pytest.raises(ValueError, match="SSRF"):
                await safe_http_get("https://pub.example/", http_client=c1)

        async with httpx.AsyncClient(transport=httpx.MockTransport(redir_to_priv)) as c2:
            with pytest.raises(ValueError, match="SSRF"):
                await safe_http_get("https://pub.example/", http_client=c2)

        async with httpx.AsyncClient(transport=httpx.MockTransport(redir_loop)) as c3:
            with pytest.raises(ValueError, match="Redirect limit"):
                await safe_http_get("https://pub.example/", max_redirects=2, http_client=c3)

    asyncio.run(_run())

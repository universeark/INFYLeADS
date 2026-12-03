from typing import Any


def score_and_verdict(
    title: str,
    company_name: str,
    signals: list[str] | list[dict[str, Any]],
    source_url: str | None = None,
) -> tuple[int, str, list[dict[str, Any]]]:
    """Explainable deterministic ICP scoring & citation-backed verdict."""
    base = 65
    title_l = title.lower()
    if any(k in title_l for k in ("vp", "head", "founder", "ceo", "director", "cto", "cro")):
        base += 15
    base += min(len(signals) * 6, 18)
    score = min(base, 98)

    reasons: list[dict[str, Any]] = []
    for sig in signals[:4]:
        if isinstance(sig, dict):
            reasons.append(
                {
                    "signal": str(sig.get("signal", "Matched ICP signal")),
                    "source_url": sig.get("source_url") or source_url,
                    "confidence": float(sig.get("confidence", 0.85)),
                }
            )
        else:
            reasons.append(
                {
                    "signal": str(sig),
                    "source_url": source_url,
                    "confidence": 0.85 if source_url else 0.65,
                }
            )

    if reasons:
        verdict = f"{'Strong Fit' if score >= 85 else 'Good Fit'} — {company_name} ({title}): {reasons[0]['signal']}."
    else:
        verdict = f"Moderate Fit — {company_name} matches baseline ICP criteria."
    return score, verdict, reasons

import math
from typing import List
from app.schemas.schemas import TrafficModelConfig

def generate_traffic_timeline(config: TrafficModelConfig) -> List[float]:
    """Generates per-second RPS values for the duration of the simulation."""
    duration = max(1, config.duration_seconds)
    timeline = []

    pattern = config.pattern.lower()
    base_rps = max(1.0, config.base_rps)
    peak_rps = max(base_rps, config.peak_rps)

    for t in range(duration):
        if pattern == "constant":
            rps = base_rps

        elif pattern == "ramp":
            ramp_dur = config.ramp_duration_seconds or (duration // 2)
            if t < ramp_dur:
                progress = t / max(1, ramp_dur)
                rps = base_rps + progress * (peak_rps - base_rps)
            else:
                rps = peak_rps

        elif pattern == "spike":
            spike_start = config.spike_start_second or 20
            spike_dur = config.spike_duration_seconds or 10
            if spike_start <= t < (spike_start + spike_dur):
                rps = peak_rps
            else:
                rps = base_rps

        elif pattern == "wave":
            # Sinusoidal traffic variation
            period = 30.0  # 30 second cycle
            amplitude = (peak_rps - base_rps) / 2.0
            midpoint = base_rps + amplitude
            rps = midpoint + amplitude * math.sin((2 * math.pi / period) * t)

        else:
            rps = base_rps

        timeline.append(max(0.0, float(rps)))

    return timeline

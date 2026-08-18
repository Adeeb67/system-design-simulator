# AI Architectural Review Layer

## Architecture Principle
The AI evaluation module synthesizes **real deterministic simulation data** into structured technical reviews. AI does NOT invent simulation numbers or scores.

## Review Output Structure
1. **Overview**: Executive summary of throughput, total requests, error rate, P95 latency, score, and estimated cost.
2. **Strengths**: Specific architectural design strengths based on observed low latency and cache efficiency.
3. **Weaknesses**: Identified SPOFs, bottlenecks, and missing redundancy.
4. **Deep Bottleneck Diagnosis**: Technical breakdown of the component causing throughput restrictions.
5. **Reliability & Scalability Risks**: Operational risks under sudden traffic surges or instance outages.
6. **Security Concerns**: Missing API Gateways, exposed DB endpoints, or rate-limiting gaps.
7. **Cost Optimization Tips**: Actionable recommendations to reduce cloud spend.
8. **Prioritized Recommendation Plan**: Step-by-step guidance to improve system score.

# Security & Child Privacy Policy

OrbitClass is built for classrooms and tutoring centers serving minors. Security and data minimization are non-negotiable.

## Built-in Privacy Defaults (Community Edition)

- **No student login accounts**: Students do not create accounts or log in; staff enter minimal roster data.
- **Name masking on live screens**: Toggle **Display First Name + Last Initial** (e.g., `Liam M.`) for classroom projection.
- **Data portability & hard delete**: Administrators can export student data as CSV or permanently hard-delete student records from `/students`.
- **No hardcoded session secret**: On first launch, if `SESSION_SECRET` is not set, OrbitClass generates a cryptographically random 32-byte secret persisted in the data volume (`.orbitclass-secret`).
- **Mandatory password rotation**: Default seeded accounts prompt for password change on first sign-in.

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities. Use GitHub's **Private Vulnerability Reporting** (Security Advisories tab on this repository) and include reproduction steps and affected versions.

## Regulatory Note for Self-Hosters

When you self-host OrbitClass Community Edition, **your organization is the data controller and operator** responsible for compliance with applicable local student privacy laws (such as US COPPA / FERPA or EU GDPR). If you need a managed cloud deployment with a Data Processing Agreement (DPA), automated encrypted backups, and dedicated compliance controls, apply for OrbitClass Cloud Early Access.

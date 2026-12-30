const TABLES = [
  {
    name: 'users',
    entity: 'User.java',
    columns: [
      'id BIGINT PK AUTO_INCREMENT',
      'full_name VARCHAR(120) NOT NULL',
      'email VARCHAR(160) UNIQUE NOT NULL',
      'password_hash VARCHAR(100) NOT NULL (BCrypt)',
      'role VARCHAR(20) NOT NULL (ROLE_ADMIN | ROLE_USER)',
      'badge_number VARCHAR(40)',
      'phone VARCHAR(30)',
    ],
  },
  {
    name: 'crime_records',
    entity: 'CrimeRecord.java',
    columns: [
      'id BIGINT PK AUTO_INCREMENT',
      'case_id VARCHAR(40) UNIQUE NOT NULL',
      'title VARCHAR(180) NOT NULL',
      'category VARCHAR(80) NOT NULL',
      'severity VARCHAR(20) NOT NULL',
      'status VARCHAR(30) NOT NULL',
      'location VARCHAR(200) NOT NULL',
      'incident_date DATE NOT NULL',
      'created_by_id BIGINT FK → users(id)',
    ],
  },
  {
    name: 'fir_records',
    entity: 'FirRecord.java',
    columns: [
      'id BIGINT PK AUTO_INCREMENT',
      'fir_number VARCHAR(40) UNIQUE NOT NULL',
      'crime_record_id BIGINT UNIQUE FK → crime_records(id)',
      'police_station VARCHAR(140) NOT NULL',
      'filed_by_name VARCHAR(120) NOT NULL',
      'officer_in_charge VARCHAR(120) NOT NULL',
      'filed_date DATE NOT NULL',
      'status VARCHAR(30) NOT NULL',
    ],
  },
  {
    name: 'complaints',
    entity: 'Complaint.java',
    columns: [
      'id BIGINT PK AUTO_INCREMENT',
      'complaint_id VARCHAR(40) UNIQUE NOT NULL',
      'submitted_by_id BIGINT FK → users(id)',
      'linked_fir_id BIGINT FK → fir_records(id)',
      'title VARCHAR(180) NOT NULL',
      'category VARCHAR(80) NOT NULL',
      'status VARCHAR(30) NOT NULL',
      'admin_remarks TEXT',
    ],
  },
  {
    name: 'audit_logs',
    entity: 'AuditLog.java',
    columns: [
      'id BIGINT PK AUTO_INCREMENT',
      'actor_email VARCHAR(160) NOT NULL',
      'actor_role VARCHAR(30) NOT NULL',
      'action VARCHAR(60) NOT NULL',
      'entity_type VARCHAR(40) NOT NULL',
      'entity_ref VARCHAR(60) NOT NULL',
      'created_at TIMESTAMP NOT NULL',
    ],
  },
];

const RBAC_RULES = [
  { route: '/login, /register, /css/**', public: 'Allowed', user: 'Allowed', admin: 'Allowed' },
  { route: '/search?q=...', public: 'Redirect', user: 'Allowed', admin: 'Allowed' },
  { route: '/citizen/dashboard', public: 'Redirect', user: 'Allowed', admin: 'Allowed' },
  { route: '/citizen/complaints/new', public: 'Redirect', user: 'Allowed', admin: 'Allowed' },
  { route: '/citizen/complaints/{id}', public: 'Redirect', user: 'Owner Only', admin: 'Allowed' },
  { route: '/admin/crimes/**', public: 'Redirect', user: '403 Denied', admin: 'Full CRUD' },
  { route: '/admin/firs/**', public: 'Redirect', user: '403 Denied', admin: 'Full CRUD' },
  { route: '/admin/complaints/**', public: 'Redirect', user: '403 Denied', admin: 'Review & Escalate' },
  { route: '/admin/audit-logs', public: 'Redirect', user: '403 Denied', admin: 'Read Only' },
];

export function ArchitectureView() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Schema &amp; Security Architecture</h1>
        <p className="mt-1 text-sm text-slate-600">
          Hibernate ORM MySQL schema mappings, Spring Security 6 RBAC policy, and local setup steps.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">01. MySQL &amp; Hibernate ORM Entities</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {TABLES.map((table) => (
            <div key={table.name} className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-2">
                <span className="font-mono text-sm font-semibold text-slate-900">{table.name}</span>
                <span className="font-mono text-xs text-slate-500">{table.entity}</span>
              </div>
              <ul className="mt-3 space-y-1.5 font-mono text-xs text-slate-600">
                {table.columns.map((col) => (
                  <li key={col}>{col}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">02. Spring Security 6 Role-Based Access Matrix</h2>
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="px-4 py-3">Endpoint Pattern</th>
                <th className="px-4 py-3">Anonymous</th>
                <th className="px-4 py-3">ROLE_USER (Citizen)</th>
                <th className="px-4 py-3">ROLE_ADMIN (Officer)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {RBAC_RULES.map((rule) => (
                <tr key={rule.route} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-900">{rule.route}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{rule.public}</td>
                  <td className={`px-4 py-3 text-xs ${rule.user === '403 Denied' ? 'font-medium text-red-700' : 'text-slate-700'}`}>
                    {rule.user}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-emerald-700">{rule.admin}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs text-slate-600">
            <div className="font-mono font-semibold text-slate-900">Hibernate Dynamic Search</div>
            <p className="mt-1.5 leading-5">
              <span className="font-mono text-slate-800">CrimeRecordSpecifications</span> and <span className="font-mono text-slate-800">FirRecordSpecifications</span> build parameterized JPA Criteria predicates for Case ID, suspect details, date range, status, and keyword across joined tables.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs text-slate-600">
            <div className="font-mono font-semibold text-slate-900">Spring Security + Hibernate Auth</div>
            <p className="mt-1.5 leading-5">
              <span className="font-mono text-slate-800">DaoAuthenticationProvider</span> loads <span className="font-mono text-slate-800">CustomUserDetails</span> via Hibernate, verifies BCrypt(12) hashes, enforces HTTP-method &amp; <span className="font-mono text-slate-800">@PreAuthorize</span> RBAC, and logs logins and 403 denials in <span className="font-mono text-slate-800">audit_logs</span>.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">03. Running Locally with MySQL &amp; Maven</h2>
        <div className="overflow-x-auto rounded-lg bg-slate-950 p-5 font-mono text-xs leading-6 text-slate-100">
          <pre>{`# 1. Create the MySQL 8 database
mysql -u root -p -e "CREATE DATABASE crime_records_db CHARACTER SET utf8mb4;"

# 2. Export database credentials
export DB_URL="jdbc:mysql://localhost:3306/crime_records_db?useSSL=false&serverTimezone=UTC"
export DB_USERNAME="root"
export DB_PASSWORD="your_mysql_password"

# 3. Extract the downloaded ZIP and launch Spring Boot
cd crime-records-management-system
mvn spring-boot:run

# Seeded accounts (local development only)
# Admin Officer : admin@crms.gov   / Admin@1234
# Citizen User  : citizen@crms.gov / Citizen@1234`}</pre>
        </div>
      </section>
    </div>
  );
}

import type { SourceFileEntry } from '../types';

export const SPRING_BOOT_TEMPLATE_FILES: SourceFileEntry[] = [
  {
    path: 'src/main/resources/templates/auth/login.html',
    category: 'Thymeleaf UI',
    language: 'html',
    summary: 'Spring Security form login template rendered by Thymeleaf.',
    content: `<!DOCTYPE html>
<html xmlns:th="http://www.thymeleaf.org" lang="en">
<head>
    <meta charset="UTF-8"/>
    <title>Sign In — TraceVault</title>
    <link rel="stylesheet" th:href="@{/css/app.css}"/>
</head>
<body class="bg-slate-50">
<main class="auth-shell">
    <h1>TraceVault</h1>
    <p>Sign in with your organization account to manage software defects and project releases.</p>

    <div th:if="\${param.error}" class="alert-error">Invalid email or password.</div>
    <div th:if="\${param.logout}" class="alert-info">You have been signed out.</div>

    <form th:action="@{/login}" method="post">
        <label for="username">Work Email</label>
        <input id="username" name="username" type="email" required autofocus/>

        <label for="password">Password</label>
        <input id="password" name="password" type="password" required/>

        <button type="submit">Sign In</button>
    </form>
</main>
</body>
</html>
`,
  },
  {
    path: 'src/main/resources/templates/dashboard.html',
    category: 'Thymeleaf UI',
    language: 'html',
    summary: 'Main Thymeleaf dashboard with bug counts and recent issues table.',
    content: `<!DOCTYPE html>
<html xmlns:th="http://www.thymeleaf.org"
      xmlns:sec="http://www.thymeleaf.org/extras/spring-security" lang="en">
<head>
    <meta charset="UTF-8"/>
    <title>Dashboard — TraceVault</title>
    <link rel="stylesheet" th:href="@{/css/app.css}"/>
</head>
<body>
<header>
    <a th:href="@{/}">TraceVault</a>
    <nav>
        <a th:href="@{/}">Overview</a>
        <a th:href="@{/bugs}">Issues</a>
        <a sec:authorize="hasRole('ADMIN')" th:href="@{/admin/projects}">Projects</a>
    </nav>
    <a th:href="@{/bugs/new}" class="btn-primary">Log Bug</a>
</header>

<main>
    <section class="kpi-grid">
        <div><span>Total Bugs</span><strong th:text="\${totalBugs}">0</strong></div>
        <div><span>Open</span><strong th:text="\${openCount}">0</strong></div>
        <div><span>In Progress</span><strong th:text="\${inProgressCount}">0</strong></div>
        <div><span>Resolved</span><strong th:text="\${resolvedCount}">0</strong></div>
    </section>

    <section>
        <h2>Recent Issues</h2>
        <table>
            <thead>
                <tr><th>ID</th><th>Title</th><th>Project</th><th>Status</th><th>Assignee</th></tr>
            </thead>
            <tbody>
                <tr th:each="bug : \${recentBugs}">
                    <td><a th:href="@{/bugs/{id}(id=\${bug.id})}" th:text="\${bug.bugKey}">CORE-101</a></td>
                    <td th:text="\${bug.title}">Sample title</td>
                    <td th:text="\${bug.project.name}">Core API</td>
                    <td th:text="\${bug.status.label}">Open</td>
                    <td th:text="\${bug.assignee != null ? bug.assignee.fullName : 'Unassigned'}">Unassigned</td>
                </tr>
            </tbody>
        </table>
    </section>
</main>
</body>
</html>
`,
  },
  {
    path: 'src/main/resources/templates/bugs/list.html',
    category: 'Thymeleaf UI',
    language: 'html',
    summary: 'Searchable bug ledger filtering by Bug ID/keyword, status, priority, and project.',
    content: `<!DOCTYPE html>
<html xmlns:th="http://www.thymeleaf.org" lang="en">
<head>
    <meta charset="UTF-8"/>
    <title>Issues — TraceVault</title>
    <link rel="stylesheet" th:href="@{/css/app.css}"/>
</head>
<body>
<main>
    <h1>Bug Ledger</h1>
    <form th:action="@{/bugs}" method="get" class="filter-bar">
        <input type="text" name="q" th:value="\${q}" placeholder="Search by ID (e.g. CORE-101) or title"/>
        <select name="status">
            <option value="">All Statuses</option>
            <option th:each="s : \${statuses}" th:value="\${s}" th:text="\${s.label}"
                    th:selected="\${s == selectedStatus}"></option>
        </select>
        <select name="priority">
            <option value="">All Priorities</option>
            <option th:each="p : \${priorities}" th:value="\${p}" th:text="\${p.label}"
                    th:selected="\${p == selectedPriority}"></option>
        </select>
        <select name="projectId">
            <option value="">All Projects</option>
            <option th:each="proj : \${projects}" th:value="\${proj.id}" th:text="\${proj.name}"
                    th:selected="\${proj.id == selectedProjectId}"></option>
        </select>
        <button type="submit">Filter</button>
    </form>

    <table>
        <thead>
            <tr><th>ID</th><th>Title</th><th>Priority</th><th>Status</th><th>Assignee</th></tr>
        </thead>
        <tbody>
            <tr th:each="bug : \${bugs}">
                <td><a th:href="@{/bugs/{id}(id=\${bug.id})}" th:text="\${bug.bugKey}">CORE-101</a></td>
                <td th:text="\${bug.title}">Title</td>
                <td th:text="\${bug.priority.label}">High</td>
                <td th:text="\${bug.status.label}">Open</td>
                <td th:text="\${bug.assignee != null ? bug.assignee.fullName : 'Unassigned'}">Unassigned</td>
            </tr>
        </tbody>
    </table>
</main>
</body>
</html>
`,
  },
  {
    path: 'src/main/resources/templates/bugs/detail.html',
    category: 'Thymeleaf UI',
    language: 'html',
    summary: 'Bug detail template with role-protected status update, assignment, comments, and history.',
    content: `<!DOCTYPE html>
<html xmlns:th="http://www.thymeleaf.org"
      xmlns:sec="http://www.thymeleaf.org/extras/spring-security" lang="en">
<head>
    <meta charset="UTF-8"/>
    <title th:text="\${bug.bugKey + ' — TraceVault'}">Bug Detail</title>
    <link rel="stylesheet" th:href="@{/css/app.css}"/>
</head>
<body>
<main>
    <p><a th:href="@{/bugs}">Back to Issues</a></p>
    <h1 th:text="\${bug.bugKey + ': ' + bug.title}">CORE-101</h1>
    <p th:text="\${bug.description}">Description</p>
    <h3>Steps to Reproduce</h3>
    <pre th:text="\${bug.stepsToReproduce}"></pre>

    <section sec:authorize="hasAnyRole('ADMIN', 'DEVELOPER')">
        <form th:action="@{/bugs/{id}/status(id=\${bug.id})}" method="post">
            <label for="status">Status</label>
            <select id="status" name="status">
                <option th:each="s : \${statuses}" th:value="\${s}" th:text="\${s.label}"
                        th:selected="\${s == bug.status}"></option>
            </select>
            <button type="submit">Update Status</button>
        </form>

        <form th:action="@{/bugs/{id}/assign(id=\${bug.id})}" method="post">
            <label for="assigneeId">Assignee</label>
            <select id="assigneeId" name="assigneeId">
                <option value="">Unassigned</option>
                <option th:each="dev : \${developers}" th:value="\${dev.id}" th:text="\${dev.fullName}"
                        th:selected="\${bug.assignee != null and dev.id == bug.assignee.id}"></option>
            </select>
            <button type="submit">Assign</button>
        </form>
    </section>

    <section>
        <h3>Comments</h3>
        <article th:each="c : \${bug.comments}">
            <strong th:text="\${c.author.fullName}">Author</strong>
            <p th:text="\${c.body}">Body</p>
        </article>
        <form th:action="@{/bugs/{id}/comments(id=\${bug.id})}" method="post">
            <textarea name="body" required placeholder="Add investigation notes"></textarea>
            <button type="submit">Post Comment</button>
        </form>
    </section>
</main>
</body>
</html>
`,
  },
  {
    path: 'src/main/resources/templates/bugs/form.html',
    category: 'Thymeleaf UI',
    language: 'html',
    summary: 'Thymeleaf form to log a new bug with project, severity, and optional assignee.',
    content: `<!DOCTYPE html>
<html xmlns:th="http://www.thymeleaf.org" lang="en">
<head>
    <meta charset="UTF-8"/>
    <title>Log Bug — TraceVault</title>
    <link rel="stylesheet" th:href="@{/css/app.css}"/>
</head>
<body>
<main>
    <h1>Log New Bug</h1>
    <form th:action="@{/bugs}" method="post">
        <label>Project
            <select name="projectId" required>
                <option th:each="p : \${projects}" th:value="\${p.id}" th:text="\${p.code + ' — ' + p.name}"></option>
            </select>
        </label>
        <label>Title <input type="text" name="title" required maxlength="200"/></label>
        <label>Priority
            <select name="priority" required>
                <option th:each="pr : \${priorities}" th:value="\${pr}" th:text="\${pr.label}"></option>
            </select>
        </label>
        <label>Environment <input type="text" name="environment" placeholder="Production / macOS / Chrome 124" required/></label>
        <label>Description <textarea name="description" required></textarea></label>
        <label>Steps to Reproduce <textarea name="stepsToReproduce" required></textarea></label>
        <label>Assign Developer
            <select name="assigneeId">
                <option value="">Unassigned</option>
                <option th:each="dev : \${developers}" th:value="\${dev.id}" th:text="\${dev.fullName}"></option>
            </select>
        </label>
        <button type="submit">Submit Bug</button>
    </form>
</main>
</body>
</html>
`,
  },
  {
    path: 'src/main/resources/templates/admin/projects.html',
    category: 'Thymeleaf UI',
    language: 'html',
    summary: 'Admin-only Thymeleaf view to create and archive software projects.',
    content: `<!DOCTYPE html>
<html xmlns:th="http://www.thymeleaf.org" lang="en">
<head>
    <meta charset="UTF-8"/>
    <title>Manage Projects — TraceVault</title>
    <link rel="stylesheet" th:href="@{/css/app.css}"/>
</head>
<body>
<main>
    <h1>Project Administration</h1>
    <form th:action="@{/admin/projects}" method="post">
        <input type="text" name="code" placeholder="Key (e.g. AUTH)" required maxlength="16"/>
        <input type="text" name="name" placeholder="Project name" required/>
        <input type="text" name="description" placeholder="Short description" required/>
        <select name="leadId">
            <option value="">No lead assigned</option>
            <option th:each="u : \${leads}" th:value="\${u.id}" th:text="\${u.fullName}"></option>
        </select>
        <button type="submit">Create Project</button>
    </form>

    <table>
        <thead>
            <tr><th>Key</th><th>Name</th><th>Lead</th><th>Status</th><th>Action</th></tr>
        </thead>
        <tbody>
            <tr th:each="p : \${projects}">
                <td th:text="\${p.code}">CORE</td>
                <td th:text="\${p.name}">Core Ledger API</td>
                <td th:text="\${p.lead != null ? p.lead.fullName : 'Unassigned'}">Lead</td>
                <td th:text="\${p.status}">ACTIVE</td>
                <td>
                    <form th:action="@{/admin/projects/{id}/toggle(id=\${p.id})}" method="post">
                        <button type="submit" th:text="\${p.status == 'ACTIVE' ? 'Archive' : 'Restore'}">Archive</button>
                    </form>
                </td>
            </tr>
        </tbody>
    </table>
</main>
</body>
</html>
`,
  },
];

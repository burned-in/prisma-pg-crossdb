export const locales = ['en', 'ko', 'zh-cn', 'jp'] as const;

export type Locale = (typeof locales)[number];

export type DocSlug =
  | 'getting-started'
  | 'concepts'
  | 'config'
  | 'cli'
  | 'schema-build'
  | 'fdw-control-schema'
  | 'package-managers'
  | 'safety';

export type CodeBlock = {
  readonly label: string;
  readonly code: string;
};

export type DocSection = {
  readonly eyebrow?: string;
  readonly title: string;
  readonly body: readonly string[];
  readonly code?: CodeBlock;
  readonly bullets?: readonly string[];
};

export type DocPage = {
  readonly slug: DocSlug;
  readonly navLabel: string;
  readonly title: string;
  readonly description: string;
  readonly sections: readonly DocSection[];
};

export type SiteCopy = {
  readonly locale: Locale;
  readonly htmlLang: string;
  readonly label: string;
  readonly basePath: string;
  readonly nav: {
    readonly overview: string;
    readonly docs: string;
    readonly github: string;
    readonly language: string;
  };
  readonly hero: {
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: string;
    readonly primaryCta: string;
    readonly secondaryCta: string;
  };
  readonly overviewCards: readonly {
    readonly title: string;
    readonly body: string;
  }[];
  readonly workflow: readonly DocSection[];
  readonly docsIndex: {
    readonly eyebrow: string;
    readonly title: string;
    readonly description: string;
  };
  readonly footer: string;
  readonly docs: readonly DocPage[];
};

export const docSlugs: readonly DocSlug[] = [
  'getting-started',
  'concepts',
  'config',
  'cli',
  'schema-build',
  'fdw-control-schema',
  'package-managers',
  'safety',
];

const installCode = `npm install --save-dev @bunin/prisma-pg-crossdb
# or
pnpm add -D @bunin/prisma-pg-crossdb
bun add -d @bunin/prisma-pg-crossdb`;

const configCode = `import { defineCrossDb, env } from '@bunin/prisma-pg-crossdb';

export default defineCrossDb([
  {
    name: 'billing',
    url: env('BILLING_DATABASE_URL'),
    remoteSchema: 'public',
    modelPrefix: 'Billing',
    version: 'v202606081230',
    tables: [
      {
        table: 'Invoice',
        model: 'BillingInvoice',
        columns: [
          { name: 'id', type: 'String', id: true },
          { name: 'userId', type: 'String' },
          { name: 'amount', type: 'Decimal' }
        ]
      }
    ],
    relations: [
      {
        name: 'UserBillingInvoices',
        from: 'public.User',
        to: 'billing.Invoice',
        kind: 'hasMany',
        as: 'invoices',
        backAs: 'user',
        fields: { id: 'userId' }
      }
    ]
  }
]);`;

const anchorCode = `model User {
  id    String @id
  email String @unique

  // @crossdb.relations

  @@schema("public")
}`;

const buildCode = `pxdb plan
pxdb apply        # writes reviewable postgres_fdw SQL by default
pxdb build        # writes prisma/.crossdb/schema.built.prisma
pxdb generate     # build + prisma generate --schema prisma/.crossdb/schema.built.prisma`;

const fdwCode = `CREATE EXTENSION IF NOT EXISTS postgres_fdw;
CREATE SERVER IF NOT EXISTS "pxdb_billing" FOREIGN DATA WRAPPER postgres_fdw ...;
CREATE SCHEMA IF NOT EXISTS "xdb_billing_v202606081230";
IMPORT FOREIGN SCHEMA "public"
LIMIT TO ("Invoice")
FROM SERVER "pxdb_billing"
INTO "xdb_billing_v202606081230";`;

const pmCode = `pxdb generate --package-manager bun
PXDB_PACKAGE_MANAGER=pnpm pxdb generate

# detection priority:
# bun.lock/bun.lockb -> pnpm-lock.yaml -> yarn.lock -> package-lock.json -> npm`;

const translatedDocText: Record<
  Exclude<Locale, 'en'>,
  Record<DocSlug, Omit<DocPage, 'slug'>>
> = {
  ko: {
    'getting-started': {
      navLabel: '시작하기',
      title: '시작하기',
      description:
        'pxdb 설치, anchor comment 추가, 최소 config 작성, built Prisma artifact 생성을 한 번에 이해합니다.',
      sections: [
        {
          eyebrow: '1단계',
          title: '개발 도구로 설치합니다.',
          body: [
            'pxdb는 DB/schema 준비와 Prisma Client 생성 단계에서 쓰는 CLI입니다. Prisma와 같은 프로젝트에 dev dependency로 두세요.',
          ],
          code: { label: '설치', code: installCode },
        },
        {
          eyebrow: '2단계',
          title:
            'built artifact에 relation field를 넣을 위치를 anchor로 표시합니다.',
          body: [
            '원본 파일은 수정되지 않습니다. anchor는 schema.built.prisma 안에서만 generated relation field가 들어갈 위치를 알려줍니다.',
          ],
          code: { label: '사용자 Prisma model', code: anchorCode },
        },
        {
          eyebrow: '3단계',
          title: 'crossdb.config.ts를 만들고 안전한 명령부터 실행합니다.',
          body: [
            '먼저 pxdb plan과 pxdb build로 결과를 확인하세요. postgres_fdw SQL을 검토한 뒤 적용합니다.',
          ],
          code: {
            label: 'Config와 명령',
            code: `${configCode}\n\n${buildCode}`,
          },
        },
      ],
    },
    concepts: {
      navLabel: '개념',
      title: '핵심 개념',
      description:
        'primary DB, remote, mounted schema, companion schema, built schema, anchor를 설명합니다.',
      sections: [
        {
          title:
            '하나의 primary Prisma datasource와 여러 mounted PostgreSQL remote.',
          body: [
            'Prisma는 primary DB에 연결합니다. postgres_fdw가 선택된 원격 테이블을 버전 스키마로 노출합니다.',
          ],
          bullets: [
            'primary DB가 Prisma datasource를 소유합니다.',
            'remote DB 연결은 postgres_fdw만 사용합니다.',
            'versioned schema는 refresh를 검토 가능하게 만듭니다.',
          ],
        },
        {
          title: 'Companion schema와 built schema가 생성 코드를 분리합니다.',
          body: [
            'CrossDB는 generated Prisma model을 별도 파일로 만들고, Prisma generate용 built artifact를 생성합니다.',
          ],
        },
        {
          title: 'Anchor는 relation patch에 대한 명시적 동의입니다.',
          body: [
            '필요한 anchor가 없으면 pxdb는 추측하지 않고 명확히 실패합니다.',
          ],
        },
      ],
    },
    config: {
      navLabel: '설정',
      title: '설정',
      description:
        '작은 Prisma 지향 config list로 remotes, tables, columns, relations를 정의합니다.',
      sections: [
        {
          title: 'Config는 의도적으로 작습니다.',
          body: [
            'remote마다 DB 이름, URL, remote schema, 선택 table, optional relation을 적습니다.',
          ],
          code: { label: 'crossdb.config.ts', code: configCode },
        },
        {
          title: '프로토타입에서는 columns가 필요합니다.',
          body: [
            'DB introspection이 확장되기 전까지 companion model 생성과 relation type 검사를 위해 column metadata가 필요합니다.',
          ],
        },
      ],
    },
    cli: {
      navLabel: 'CLI',
      title: 'CLI 명령',
      description:
        'pxdb 명령은 artifact-first입니다: plan, apply, build, generate, validate, status.',
      sections: [
        {
          title: 'apply/generate 전에 plan/build를 먼저 사용하세요.',
          body: [
            'pxdb plan은 redacted SQL과 mount 계획을 보여줍니다. pxdb build는 사용자 schema를 건드리지 않고 Prisma artifact를 씁니다.',
          ],
          code: { label: '일반 흐름', code: buildCode },
        },
        {
          title: 'init/apply는 명시적으로 요청할 때만 SQL을 실행합니다.',
          body: [
            '--execute가 없으면 SQL은 검토용 파일로 저장됩니다. --execute를 쓰면 psql과 DATABASE_URL 또는 --database-url이 필요합니다.',
          ],
        },
      ],
    },
    'schema-build': {
      navLabel: 'Schema Build',
      title: 'Schema Build Pipeline',
      description:
        'pxdb가 crossdb.generated.prisma와 schema.built.prisma를 만드는 방식입니다.',
      sections: [
        {
          title: 'built schema만 Prisma generate에 전달합니다.',
          body: [
            'pxdb는 .crossdb를 제외한 사용자 schema folder를 읽고 companion model을 만든 뒤 anchor patch와 datasource schemas를 built artifact에 반영합니다.',
          ],
        },
        {
          title: '위험한 출력은 쓰기 전에 collision check로 실패합니다.',
          body: [
            'generated model 충돌, relation field 충돌, missing anchor, generated schema 충돌, relation scalar type mismatch를 검사합니다.',
          ],
        },
      ],
    },
    'fdw-control-schema': {
      navLabel: 'FDW & Control Schema',
      title: 'postgres_fdw와 _prisma_crossdb',
      description:
        'pxdb가 생성하는 SQL과 control schema가 저장하는 metadata입니다.',
      sections: [
        {
          title: '원격 연결 방식은 postgres_fdw뿐입니다.',
          body: [
            'extension, server, user mapping, versioned schema, IMPORT FOREIGN SCHEMA SQL을 생성합니다.',
          ],
          code: { label: 'FDW 형태', code: fdwCode },
        },
        {
          title:
            '_prisma_crossdb는 metadata만 저장하고 password는 저장하지 않습니다.',
          body: [
            'migrations, remotes, schema_versions, mounted_tables, model_mappings, relations를 포함합니다. 전체 URL과 password는 저장하면 안 됩니다.',
          ],
        },
      ],
    },
    'package-managers': {
      navLabel: 'Package Managers',
      title: 'Package Manager 지원',
      description:
        'npm, yarn, pnpm, bun을 lockfile detection과 override로 지원합니다.',
      sections: [
        {
          title: 'pxdb generate는 package manager를 감지합니다.',
          body: [
            'CLI flag가 PXDB_PACKAGE_MANAGER보다 우선하고, env는 lockfile detection보다 우선합니다.',
          ],
          code: { label: 'Override와 우선순위', code: pmCode },
        },
      ],
    },
    safety: {
      navLabel: 'Safety & Non-goals',
      title: '안전 규칙과 Non-goals',
      description:
        '프로토타입을 이해 가능하고 검토 가능하게 유지하는 중요한 경계입니다.',
      sections: [
        {
          title: 'pxdb가 하지 않아야 하는 것.',
          body: ['이것들은 빠진 기능이 아니라 제품 경계입니다.'],
          bullets: [
            'dblink 없음.',
            '사용자 Prisma schema 수정 없음.',
            'Prisma Client monkey patch 없음.',
            'Prisma query/result type 수동 생성 없음.',
            'cross-database write orchestration, saga, orphan repair, two-phase commit 없음.',
          ],
        },
        {
          title:
            'Prisma Migrate는 built CrossDB schema가 아니라 사용자 schema에 실행하세요.',
          body: [
            'CrossDB-managed schema는 Prisma Migrate가 만들거나 변경하거나 삭제하면 안 됩니다. built schema는 Prisma Client 생성용입니다.',
          ],
        },
      ],
    },
  },
  'zh-cn': makeCompactTranslation('zh-cn'),
  jp: makeCompactTranslation('jp'),
};

function makeCompactTranslation(
  locale: 'zh-cn' | 'jp',
): Record<DocSlug, Omit<DocPage, 'slug'>> {
  const isZh = locale === 'zh-cn';
  const labels: Record<DocSlug, string> = isZh
    ? {
        'getting-started': '入门',
        concepts: '概念',
        config: '配置',
        cli: 'CLI',
        'schema-build': 'Schema Build',
        'fdw-control-schema': 'FDW & Control Schema',
        'package-managers': 'Package Managers',
        safety: 'Safety & Non-goals',
      }
    : {
        'getting-started': 'はじめに',
        concepts: '概念',
        config: '設定',
        cli: 'CLI',
        'schema-build': 'Schema Build',
        'fdw-control-schema': 'FDW & Control Schema',
        'package-managers': 'Package Managers',
        safety: 'Safety & Non-goals',
      };
  const descriptions: Record<DocSlug, string> = isZh
    ? {
        'getting-started':
          '安装 pxdb，添加 anchor comment，编写最小配置，并生成 built Prisma artifact。',
        concepts:
          '理解 primary database、remote、mounted schema、companion schema、built schema 和 anchors。',
        config:
          '使用小而 Prisma-oriented 的 config list 定义 remotes、tables、columns 和 relations。',
        cli: 'pxdb 命令以 artifact 为先：plan、apply、build、generate、validate、status。',
        'schema-build':
          'pxdb 如何创建 crossdb.generated.prisma 和 schema.built.prisma。',
        'fdw-control-schema':
          'pxdb 生成什么 SQL，以及 _prisma_crossdb 保存什么 metadata。',
        'package-managers':
          'npm、yarn、pnpm、bun 通过 lockfile detection 和 override 支持。',
        safety: '这些边界让 prototype 可理解、可审查。',
      }
    : {
        'getting-started':
          'pxdb のインストール、anchor comment、最小 config、built Prisma artifact の生成を説明します。',
        concepts:
          'primary database、remote、mounted schema、companion schema、built schema、anchors を説明します。',
        config:
          '小さな Prisma-oriented config list で remotes、tables、columns、relations を定義します。',
        cli: 'pxdb コマンドは artifact-first です: plan、apply、build、generate、validate、status。',
        'schema-build':
          'pxdb が crossdb.generated.prisma と schema.built.prisma を作る方法です。',
        'fdw-control-schema':
          'pxdb が生成する SQL と _prisma_crossdb が保存する metadata です。',
        'package-managers':
          'npm、yarn、pnpm、bun を lockfile detection と override でサポートします。',
        safety: 'prototype を理解可能でレビュー可能に保つ重要な境界です。',
      };
  const pageBodies: Record<DocSlug, readonly string[]> = isZh
    ? {
        'getting-started': [
          '先安装 @bunin/prisma-pg-crossdb，然后在用户 model 中加入 // @crossdb.relations anchor。',
          '原始 Prisma 文件不会被修改。pxdb 只在 .crossdb 中生成 companion schema 与 built schema。',
        ],
        concepts: [
          'Prisma 连接一个 primary datasource；postgres_fdw 把远程 PostgreSQL 表挂载为本地 versioned schema。',
          '生成 model 名称保持稳定，@@schema 指向当前活跃的 mounted schema version。',
        ],
        config: [
          '每个 remote 声明 URL、remoteSchema、tables、columns 和可选 relations。',
          '当前 prototype 需要 column metadata 来生成 Prisma model 并检查 relation scalar type。',
        ],
        cli: [
          'pxdb plan 和 pxdb build 是安全的起点：它们生成可审查输出，不会修改用户 schema。',
          'pxdb apply 或 init 只有在 --execute 时才通过 psql 执行 SQL。',
        ],
        'schema-build': [
          'schema.built.prisma 合并用户 schema、companion generated schema、anchor relation patches 和 datasource schemas。',
          'Prisma generate 只针对 built schema 运行，因此最终 Client 类型由 Prisma 自己生成。',
        ],
        'fdw-control-schema': [
          'pxdb 生成 CREATE EXTENSION、CREATE SERVER、USER MAPPING、CREATE SCHEMA 和 IMPORT FOREIGN SCHEMA。',
          '_prisma_crossdb 保存 migrations、remotes、schema_versions、mounted_tables、model_mappings 和 relations，但不保存 password。',
        ],
        'package-managers': [
          'CLI flag 优先于 PXDB_PACKAGE_MANAGER，环境变量优先于 lockfile detection。',
          '检测顺序是 bun、pnpm、yarn、npm，未找到 lockfile 时回退到 npm。',
        ],
        safety: [
          '不支持 dblink，不修改用户 schema，不 monkey patch Prisma Client，不手动重建 Prisma 类型。',
          'Prisma Migrate 应针对用户 schema 运行，而不是针对 built CrossDB schema。',
        ],
      }
    : {
        'getting-started': [
          '@bunin/prisma-pg-crossdb をインストールし、ユーザー model に // @crossdb.relations anchor を追加します。',
          '元の Prisma ファイルは変更されません。pxdb は .crossdb に companion schema と built schema を生成します。',
        ],
        concepts: [
          'Prisma は 1 つの primary datasource に接続し、postgres_fdw がリモート PostgreSQL テーブルをローカルの versioned schema として公開します。',
          '生成 model 名は安定し、@@schema が現在有効な mounted schema version を指します。',
        ],
        config: [
          '各 remote に URL、remoteSchema、tables、columns、任意の relations を定義します。',
          '現在の prototype では Prisma model 生成と relation scalar type check のため column metadata が必要です。',
        ],
        cli: [
          'pxdb plan と pxdb build は安全な出発点です。レビュー可能な出力を生成し、ユーザー schema は変更しません。',
          'pxdb apply または init は --execute がある場合だけ psql で SQL を実行します。',
        ],
        'schema-build': [
          'schema.built.prisma はユーザー schema、companion generated schema、anchor relation patches、datasource schemas を統合します。',
          'Prisma generate は built schema に対してだけ実行されるため、最終 Client 型は Prisma 自身が生成します。',
        ],
        'fdw-control-schema': [
          'pxdb は CREATE EXTENSION、CREATE SERVER、USER MAPPING、CREATE SCHEMA、IMPORT FOREIGN SCHEMA を生成します。',
          '_prisma_crossdb は migrations、remotes、schema_versions、mounted_tables、model_mappings、relations を保存しますが password は保存しません。',
        ],
        'package-managers': [
          'CLI flag は PXDB_PACKAGE_MANAGER より優先され、環境変数は lockfile detection より優先されます。',
          '検出順は bun、pnpm、yarn、npm で、lockfile がない場合は npm に戻ります。',
        ],
        safety: [
          'dblink は非対応、ユーザー schema は変更しない、Prisma Client を monkey patch しない、Prisma 型を手動再実装しません。',
          'Prisma Migrate は built CrossDB schema ではなくユーザー schema に対して実行します。',
        ],
      };
  return Object.fromEntries(
    docSlugs.map((slug) => [
      slug,
      {
        navLabel: labels[slug],
        title: labels[slug],
        description: descriptions[slug],
        sections: [
          { title: labels[slug], body: pageBodies[slug] },
          {
            title: isZh ? '关键命令与产物' : '主要コマンドと生成物',
            body: [
              isZh
                ? '先运行 plan/build，审查 SQL 与 schema artifact，再执行 apply/generate。'
                : 'まず plan/build を実行し、SQL と schema artifact をレビューしてから apply/generate を実行します。',
            ],
            code: { label: 'pxdb', code: buildCode },
          },
          {
            title: isZh ? '安全边界' : '安全境界',
            body: [
              isZh
                ? '不支持 dblink，不修改用户 schema，不 monkey patch Prisma Client，不手动重建 Prisma 类型。'
                : 'dblink は非対応、ユーザー schema は変更しない、Prisma Client を monkey patch しない、Prisma 型を手動再実装しません。',
            ],
          },
        ],
      },
    ]),
  ) as unknown as Record<DocSlug, Omit<DocPage, 'slug'>>;
}

export const site = {
  en: {
    locale: 'en',
    htmlLang: 'en',
    label: 'English',
    basePath: '',
    nav: {
      overview: 'Overview',
      docs: 'Docs',
      github: 'GitHub',
      language: 'Language',
    },
    hero: {
      eyebrow: 'Prisma PG CrossDB / pxdb',
      title:
        'Prisma relations across PostgreSQL databases, without rewriting Prisma types.',
      subtitle:
        'Mount selected remote PostgreSQL tables with postgres_fdw, build a reviewable Prisma schema artifact, and let Prisma generate the final Client types from that built schema.',
      primaryCta: 'Start with the docs',
      secondaryCta: 'See the safety rules',
    },
    overviewCards: [
      {
        title: 'PostgreSQL-only on purpose',
        body: 'The project keeps one database story: PostgreSQL plus postgres_fdw. No dblink, no MySQL, no SQLite, no hidden adapters.',
      },
      {
        title: 'User schema stays untouched',
        body: 'Your hand-written Prisma files remain the source of truth. CrossDB writes companion and built artifacts under .crossdb.',
      },
      {
        title: 'Prisma owns the types',
        body: 'CrossDB does not monkey patch Prisma Client or recreate query/result types. Prisma generate runs against the built schema.',
      },
    ],
    workflow: [
      {
        eyebrow: 'Mental model',
        title:
          'Treat remote tables as versioned mounted schemas in the primary database.',
        body: [
          'pxdb creates versioned schemas such as xdb_billing_v202606081230 in your primary PostgreSQL database. Prisma still connects to one primary datasource.',
          'Generated Prisma models keep stable names like BillingInvoice while @@schema points at the active mounted schema version.',
        ],
      },
      {
        eyebrow: 'Artifacts',
        title: 'Review what CrossDB generates before Prisma Client generation.',
        body: [
          'The companion schema describes mounted remote models. The built schema combines user files, companion models, anchor relation patches, and datasource schemas.',
          'Prisma Client generation uses prisma/.crossdb/schema.built.prisma, so final types come from Prisma itself.',
        ],
        code: { label: 'Workflow', code: buildCode },
      },
    ],
    docsIndex: {
      eyebrow: 'Documentation',
      title: 'A beginner-friendly path from idea to generated Prisma Client.',
      description:
        'Read in order if you are new: Getting Started, Concepts, Config, CLI, Schema Build, FDW & Control Schema, Package Managers, then Safety.',
    },
    footer:
      'Experimental. Safety boundaries are part of the design, not optional footnotes.',
    docs: [
      {
        slug: 'getting-started',
        navLabel: 'Getting Started',
        title: 'Getting Started',
        description:
          'Install pxdb, add the anchor comment, write the smallest config, and build the Prisma artifact.',
        sections: [
          {
            eyebrow: 'Step 1',
            title: 'Install the package as a development tool.',
            body: [
              'pxdb is a CLI used during database/schema preparation and Prisma Client generation. Install it next to Prisma.',
            ],
            code: { label: 'Install', code: installCode },
          },
          {
            eyebrow: 'Step 2',
            title:
              'Add an anchor where CrossDB may add relation fields in the built artifact.',
            body: [
              'The original file is never changed. The anchor only tells pxdb where to insert generated relation fields inside schema.built.prisma.',
            ],
            code: { label: 'User-owned Prisma model', code: anchorCode },
          },
          {
            eyebrow: 'Step 3',
            title: 'Create crossdb.config.ts and run the safe commands first.',
            body: [
              'Start with pxdb plan and pxdb build. Apply SQL only after you review the generated postgres_fdw statements.',
            ],
            code: {
              label: 'Config and commands',
              code: `${configCode}\n\n${buildCode}`,
            },
          },
        ],
      },
      {
        slug: 'concepts',
        navLabel: 'Concepts',
        title: 'Core Concepts',
        description:
          'Understand primary database, remotes, mounted schemas, companion schema, built schema, and anchors.',
        sections: [
          {
            title:
              'One primary Prisma datasource, many mounted PostgreSQL remotes.',
            body: [
              'Prisma connects to the primary database. postgres_fdw exposes selected remote tables inside versioned local schemas.',
            ],
            bullets: [
              'Primary database owns the Prisma datasource.',
              'Remote databases are mounted through postgres_fdw only.',
              'Versioned schemas make refreshes reviewable.',
            ],
          },
          {
            title:
              'Companion schema plus built schema keeps generated code separate.',
            body: [
              'CrossDB writes generated Prisma models separately, then creates a built artifact for Prisma generate. This protects user-owned schema files.',
            ],
          },
          {
            title: 'Anchors are explicit consent for relation patches.',
            body: [
              'If a user model needs a generated relation field and the anchor is missing, pxdb fails clearly instead of guessing.',
            ],
          },
        ],
      },
      {
        slug: 'config',
        navLabel: 'Config',
        title: 'Configuration',
        description:
          'Use a small Prisma-oriented config list: remotes, tables, columns, and relations.',
        sections: [
          {
            title: 'The config is intentionally small.',
            body: [
              'Each remote names the database, its URL, the remote schema, the selected tables, and optional CrossDB relations.',
            ],
            code: { label: 'crossdb.config.ts', code: configCode },
          },
          {
            title: 'Columns are required in the prototype.',
            body: [
              'Until DB introspection is expanded, generated models need column metadata in config so pxdb can write companion Prisma models and check relation types.',
            ],
          },
        ],
      },
      {
        slug: 'cli',
        navLabel: 'CLI',
        title: 'CLI Commands',
        description:
          'pxdb commands are artifact-first: plan, apply, build, generate, validate, status.',
        sections: [
          {
            title: 'Use plan/build before apply/generate.',
            body: [
              'pxdb plan prints the intended remote mounts and redacted SQL. pxdb build writes Prisma artifacts without touching user schema files.',
            ],
            code: { label: 'Common command flow', code: buildCode },
          },
          {
            title:
              'init and apply can execute SQL only when explicitly requested.',
            body: [
              'Without --execute, SQL is written under prisma/.crossdb for review. With --execute, pxdb uses psql and requires DATABASE_URL or --database-url.',
            ],
          },
        ],
      },
      {
        slug: 'schema-build',
        navLabel: 'Schema Build',
        title: 'Schema Build Pipeline',
        description:
          'How pxdb creates crossdb.generated.prisma and schema.built.prisma.',
        sections: [
          {
            title:
              'The built schema is the only schema passed to Prisma generate.',
            body: [
              'pxdb reads all user Prisma schema folder files except .crossdb, generates companion models, applies anchor relation patches, and updates datasource schemas in the built artifact.',
            ],
          },
          {
            title: 'Collision checks fail before writing unsafe output.',
            body: [
              'pxdb fails on generated model conflicts, relation field conflicts, missing anchors, generated schema collisions, and relation scalar type mismatches.',
            ],
          },
        ],
      },
      {
        slug: 'fdw-control-schema',
        navLabel: 'FDW & Control Schema',
        title: 'postgres_fdw and _prisma_crossdb',
        description:
          'What SQL pxdb generates and what metadata the control schema stores.',
        sections: [
          {
            title: 'postgres_fdw is the only remote connection mechanism.',
            body: [
              'pxdb generates extension, server, user mapping, versioned schema, and IMPORT FOREIGN SCHEMA statements.',
            ],
            code: { label: 'FDW shape', code: fdwCode },
          },
          {
            title: '_prisma_crossdb stores metadata, not passwords.',
            body: [
              'The control schema includes migrations, remotes, schema_versions, mounted_tables, model_mappings, and relations. Full connection URLs and passwords must not be stored there.',
            ],
          },
        ],
      },
      {
        slug: 'package-managers',
        navLabel: 'Package Managers',
        title: 'Package Manager Support',
        description:
          'npm, yarn, pnpm, and bun are supported by lockfile detection and overrides.',
        sections: [
          {
            title: 'pxdb generate detects your package manager.',
            body: [
              'The CLI flag wins over PXDB_PACKAGE_MANAGER, and the environment variable wins over lockfile detection.',
            ],
            code: { label: 'Overrides and priority', code: pmCode },
          },
        ],
      },
      {
        slug: 'safety',
        navLabel: 'Safety & Non-goals',
        title: 'Safety Rules and Non-goals',
        description:
          'The important boundaries that keep the prototype understandable and reviewable.',
        sections: [
          {
            title: 'Things pxdb must not do.',
            body: [
              'These are product boundaries, not missing features. They keep the prototype safe and Prisma-native.',
            ],
            bullets: [
              'No dblink.',
              'No user Prisma schema mutation.',
              'No Prisma Client monkey patching.',
              'No manual Prisma query/result type generation.',
              'No cross-database write orchestration, saga helpers, orphan repair, or two-phase commit.',
            ],
          },
          {
            title:
              'Use Prisma Migrate against the user schema, not the built CrossDB schema.',
            body: [
              'CrossDB-managed schemas should not be created, altered, or dropped by Prisma Migrate. The built schema is for Prisma Client generation.',
            ],
          },
        ],
      },
    ],
  },
  ko: {
    locale: 'ko',
    htmlLang: 'ko',
    label: '한국어',
    basePath: '/ko',
    nav: { overview: '개요', docs: '문서', github: 'GitHub', language: '언어' },
    hero: {
      eyebrow: 'Prisma PG CrossDB / pxdb',
      title:
        'Prisma 타입을 다시 만들지 않고 PostgreSQL DB 사이의 관계를 다룹니다.',
      subtitle:
        'postgres_fdw로 원격 PostgreSQL 테이블을 마운트하고, 검토 가능한 built Prisma schema를 만든 뒤, 최종 Client 타입은 Prisma가 직접 생성하게 합니다.',
      primaryCta: '문서부터 보기',
      secondaryCta: '안전 규칙 보기',
    },
    overviewCards: [
      {
        title: 'PostgreSQL 전용',
        body: '지원 범위를 PostgreSQL + postgres_fdw 하나로 고정합니다. dblink나 다른 DB 어댑터는 다루지 않습니다.',
      },
      {
        title: '사용자 schema는 그대로',
        body: '직접 작성한 Prisma 파일은 source of truth로 남습니다. CrossDB 산출물은 .crossdb 아래에 따로 생성됩니다.',
      },
      {
        title: '타입은 Prisma가 생성',
        body: 'Prisma Client를 monkey patch 하지 않고 query/result 타입도 재구현하지 않습니다. built schema로 Prisma generate를 실행합니다.',
      },
    ],
    workflow: [
      {
        eyebrow: '핵심 모델',
        title: '원격 테이블을 primary DB의 versioned mounted schema로 봅니다.',
        body: [
          'pxdb는 xdb_billing_v202606081230 같은 버전 스키마를 primary PostgreSQL DB 안에 만듭니다. Prisma는 여전히 하나의 primary datasource에 연결합니다.',
          '생성된 Prisma model 이름은 BillingInvoice처럼 안정적으로 유지되고 @@schema만 활성 마운트 버전을 가리킵니다.',
        ],
      },
      {
        eyebrow: '산출물',
        title: 'Prisma Client 생성 전에 CrossDB 산출물을 검토합니다.',
        body: [
          'companion schema는 원격 mounted model을 담고, built schema는 사용자 파일, companion model, anchor relation patch, datasource schemas를 합친 파일입니다.',
          'Prisma Client 생성은 prisma/.crossdb/schema.built.prisma로 실행되어 최종 타입은 Prisma가 만듭니다.',
        ],
        code: { label: '워크플로', code: buildCode },
      },
    ],
    docsIndex: {
      eyebrow: '문서',
      title: '처음 보는 사람도 따라갈 수 있는 Prisma Client 생성 흐름입니다.',
      description:
        '처음이라면 시작하기, 개념, 설정, CLI, Schema Build, FDW & Control Schema, Package Managers, Safety 순서로 읽으세요.',
    },
    footer:
      '실험적 프로젝트입니다. 안전 경계는 부가 설명이 아니라 설계의 일부입니다.',
    docs: translateDocs('ko'),
  },
  'zh-cn': {
    locale: 'zh-cn',
    htmlLang: 'zh-CN',
    label: '中文',
    basePath: '/zh-cn',
    nav: { overview: '概览', docs: '文档', github: 'GitHub', language: '语言' },
    hero: {
      eyebrow: 'Prisma PG CrossDB / pxdb',
      title: '跨 PostgreSQL 数据库使用 Prisma 关系，而不重写 Prisma 类型。',
      subtitle:
        '通过 postgres_fdw 挂载远程 PostgreSQL 表，生成可审查的 Prisma schema 构建产物，并让 Prisma 自己生成最终 Client 类型。',
      primaryCta: '阅读文档',
      secondaryCta: '查看安全规则',
    },
    overviewCards: [
      {
        title: '只支持 PostgreSQL',
        body: '项目只采用 PostgreSQL + postgres_fdw。没有 dblink，也没有 MySQL、SQLite 或隐藏适配层。',
      },
      {
        title: '不修改用户 schema',
        body: '手写 Prisma 文件仍是 source of truth。CrossDB 只在 .crossdb 下写入 companion 与 built artifact。',
      },
      {
        title: '类型由 Prisma 生成',
        body: 'CrossDB 不 monkey patch Prisma Client，也不重建 query/result 类型。Prisma generate 使用 built schema。',
      },
    ],
    workflow: [
      {
        eyebrow: '心智模型',
        title: '把远程表看作 primary 数据库中的版本化挂载 schema。',
        body: [
          'pxdb 在 primary PostgreSQL 数据库中创建 xdb_billing_v202606081230 这样的版本化 schema。Prisma 仍连接一个 primary datasource。',
          '生成的 Prisma model 名称保持稳定，例如 BillingInvoice；只有 @@schema 指向当前活跃的挂载版本。',
        ],
      },
      {
        eyebrow: '产物',
        title: '在 Prisma Client 生成前审查 CrossDB 生成内容。',
        body: [
          'companion schema 描述挂载的远程 model。built schema 合并用户文件、companion model、anchor relation patch 和 datasource schemas。',
          'Prisma Client generation 使用 prisma/.crossdb/schema.built.prisma，因此最终类型来自 Prisma 本身。',
        ],
        code: { label: '工作流', code: buildCode },
      },
    ],
    docsIndex: {
      eyebrow: '文档',
      title: '面向第一次接触者的 Prisma Client 生成路径。',
      description:
        '如果你是新用户，建议按顺序阅读：入门、概念、配置、CLI、Schema Build、FDW & Control Schema、Package Managers、Safety。',
    },
    footer: '实验性项目。安全边界是设计的一部分，不是脚注。',
    docs: translateDocs('zh-cn'),
  },
  jp: {
    locale: 'jp',
    htmlLang: 'ja',
    label: '日本語',
    basePath: '/jp',
    nav: {
      overview: '概要',
      docs: 'ドキュメント',
      github: 'GitHub',
      language: '言語',
    },
    hero: {
      eyebrow: 'Prisma PG CrossDB / pxdb',
      title: 'Prisma の型を作り直さずに PostgreSQL DB 間の関係を扱います。',
      subtitle:
        'postgres_fdw でリモート PostgreSQL テーブルをマウントし、レビュー可能な built Prisma schema を作成し、最終的な Client 型は Prisma に生成させます。',
      primaryCta: 'ドキュメントを見る',
      secondaryCta: '安全ルールを見る',
    },
    overviewCards: [
      {
        title: 'PostgreSQL 専用',
        body: '対象は PostgreSQL + postgres_fdw だけです。dblink や他の DB アダプターは扱いません。',
      },
      {
        title: 'ユーザー schema は変更しない',
        body: '手書きの Prisma ファイルが source of truth です。CrossDB は .crossdb 配下に companion と built artifact を生成します。',
      },
      {
        title: '型生成は Prisma が担当',
        body: 'Prisma Client の monkey patch や query/result 型の再実装はしません。built schema で Prisma generate を実行します。',
      },
    ],
    workflow: [
      {
        eyebrow: '考え方',
        title:
          'リモートテーブルを primary DB 内の versioned mounted schema として扱います。',
        body: [
          'pxdb は xdb_billing_v202606081230 のようなバージョン付き schema を primary PostgreSQL DB に作成します。Prisma は引き続き 1 つの primary datasource に接続します。',
          '生成される Prisma model 名は BillingInvoice のように安定し、@@schema だけが有効なマウントバージョンを指します。',
        ],
      },
      {
        eyebrow: '生成物',
        title: 'Prisma Client 生成前に CrossDB の生成物をレビューします。',
        body: [
          'companion schema はマウントされたリモート model を記述します。built schema はユーザー files、companion model、anchor relation patch、datasource schemas を統合します。',
          'Prisma Client generation は prisma/.crossdb/schema.built.prisma を使うため、最終型は Prisma 自身が生成します。',
        ],
        code: { label: 'ワークフロー', code: buildCode },
      },
    ],
    docsIndex: {
      eyebrow: 'ドキュメント',
      title: '初めての人にも分かる Prisma Client 生成までの流れです。',
      description:
        '初めての場合は、Getting Started、Concepts、Config、CLI、Schema Build、FDW & Control Schema、Package Managers、Safety の順に読むのがおすすめです。',
    },
    footer: '実験的プロジェクトです。安全境界は補足ではなく設計の一部です。',
    docs: translateDocs('jp'),
  },
} satisfies Record<Locale, SiteCopy>;

function translateDocs(locale: Exclude<Locale, 'en'>): readonly DocPage[] {
  const dictionary = translatedDocText[locale];
  return docSlugs.map((slug) => ({
    slug,
    navLabel: dictionary[slug].navLabel,
    title: dictionary[slug].title,
    description: dictionary[slug].description,
    sections: dictionary[slug].sections,
  }));
}

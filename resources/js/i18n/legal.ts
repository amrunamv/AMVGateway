import { Lang } from './landing';

export type LegalDocType = 'privacy' | 'terms' | 'disclaimer';

export interface LegalSection {
    heading: string;
    body: string[];
}

export interface LegalDocContent {
    title: string;
    subtitle: string;
    updatedAt: string;
    sections: LegalSection[];
}

export const LEGAL_NAV: Record<
    Lang,
    {
        home: string;
        docs: string;
        console: string;
        privacy: string;
        terms: string;
        disclaimer: string;
        backHome: string;
    }
> = {
    id: {
        home: 'Beranda',
        docs: 'Dokumentasi',
        console: 'Console',
        privacy: 'Kebijakan Privasi',
        terms: 'Syarat & Ketentuan',
        disclaimer: 'Penafian (Disclaimer)',
        backHome: 'Kembali ke Beranda',
    },
    en: {
        home: 'Home',
        docs: 'Docs',
        console: 'Console',
        privacy: 'Privacy Policy',
        terms: 'Terms of Service',
        disclaimer: 'Disclaimer',
        backHome: 'Back to Home',
    },
    zh: {
        home: '首页',
        docs: '文档',
        console: '控制台',
        privacy: '隐私政策',
        terms: '服务条款',
        disclaimer: '免责声明',
        backHome: '返回首页',
    },
};

export const LEGAL_CONTENT: Record<Lang, Record<LegalDocType, LegalDocContent>> = {
    id: {
        privacy: {
            title: 'Kebijakan Privasi',
            subtitle: 'Bagaimana AMVGateway (ai.amvsd.id) dan PT AMV Studio Development mengelola data, kredensial BYOK, dan log permintaan.',
            updatedAt: 'Diperbarui: 5 Desember 2026',
            sections: [
                {
                    heading: '1. Pengelola Layanan',
                    body: [
                        'Layanan AMVGateway (https://ai.amvsd.id) dikelola oleh PT AMV Studio Development (Kabupaten Pekalongan, Jawa Tengah, Indonesia).',
                        'Kebijakan ini berlaku untuk penggunaan situs web, Console Hosted BYOK, endpoint API Gateway, serta AMV Coding Agent CLI.',
                    ],
                },
                {
                    heading: '2. Data yang Kami Kumpulkan & Proses',
                    body: [
                        'Kredensial Provider (BYOK / OAuth): API key upstream atau token Consumer OAuth yang Anda simpan di Console digunakan semata-mata untuk merutekan permintaan ke provider AI tujuan Anda.',
                        'Gateway API Key (amv_...): Key yang Anda buat disimpan dalam bentuk hash SHA-256 untuk autentikasi, pembatasan RPM, RBAC, dan kuota token harian.',
                        'Metrik & Log Penggunaan: Sistem mencatat metadata teknis seperti timestamp, slug provider/model, jumlah token, status HTTP, cache hit/miss, dan estimasi biaya USD.',
                        'Pembayaran Manual QRIS: Untuk aktivasi Hosted BYOK Pro melalui QRIS AMVSD (NMID: ID1026520211099), kami hanya memproses bukti transaksi dan alamat email/username Console yang Anda kirimkan ke WhatsApp resmi 0813-9178-2567.',
                    ],
                },
                {
                    heading: '3. Penyimpanan Lokal (Self-Hosted & AMV CLI)',
                    body: [
                        'Jika Anda menjalankan AMVGateway secara self-hosted atau menggunakan AMV CLI dalam mode Standalone/lokal, seluruh konfigurasi, API key, dan riwayat sesi tetap berada di perangkat atau server Anda sendiri tanpa dikirim ke server PT AMV Studio Development.',
                    ],
                },
                {
                    heading: '4. Keamanan & Pihak Ketiga',
                    body: [
                        'Kami menerapkan validasi URL anti-SSRF pada plugin/webhook, pembatasan akses berbasis kunci (RBAC), dan enkripsi transport HTTPS.',
                        'Permintaan inferensi yang Anda kirim melalui gateway akan diteruskan ke provider AI pihak ketiga pilihan Anda (seperti OpenAI, Google Gemini, Anthropic, DeepSeek, Groq, OpenRouter, dll.) dan tunduk pada kebijakan privasi masing-masing provider.',
                    ],
                },
                {
                    heading: '5. Hak Pengguna & Kontak',
                    body: [
                        'Anda berhak mencabut API key, menghapus provider, atau meminta penghapusan akun Hosted Cloud kapan saja melalui Console atau menghubungi kami via WhatsApp 0813-9178-2567 / https://amvsd.id.',
                    ],
                },
            ],
        },
        terms: {
            title: 'Syarat & Ketentuan Layanan',
            subtitle: 'Ketentuan penggunaan perangkat lunak open-source AMVGateway dan layanan Hosted Cloud BYOK Pro.',
            updatedAt: 'Diperbarui: 5 Desember 2026',
            sections: [
                {
                    heading: '1. Lisensi Open-Source vs Layanan Hosted',
                    body: [
                        'Kode sumber AMVGateway dan AMV CLI dirilis di bawah Lisensi MIT untuk penggunaan self-hosted, modifikasi, dan distribusi sesuai ketentuan lisensi MIT.',
                        'Layanan Hosted Cloud BYOK Pro di ai.amvsd.id adalah layanan terkelola opsional dengan biaya berlangganan Rp 49.000/bulan.',
                    ],
                },
                {
                    heading: '2. Skema BYOK (Bring Your Own Key)',
                    body: [
                        'Pada paket Hosted BYOK, pengguna bertanggung jawab menyediakan API key atau akun Consumer OAuth milik sendiri serta mematuhi syarat penggunaan masing-masing provider AI upstream.',
                        'Biaya token yang ditagihkan oleh provider upstream sepenuhnya menjadi tanggung jawab pengguna.',
                    ],
                },
                {
                    heading: '3. Pembayaran QRIS & Aktivasi Manual',
                    body: [
                        'Pembayaran Hosted BYOK Pro dilakukan melalui QRIS resmi merchant AMVSD (NMID: ID1026520211099, Penyelenggara: DANA) dalam mata uang IDR.',
                        'Aktivasi akun dilakukan setelah konfirmasi bukti transfer ke WhatsApp resmi 0813-9178-2567. Pembayaran yang sudah diverifikasi bersifat non-refundable kecuali terjadi kegagalan sistem dari pihak kami.',
                    ],
                },
                {
                    heading: '4. Penggunaan yang Dilarang',
                    body: [
                        'Pengguna dilarang memanfaatkan gateway untuk spam otomatis, serangan DDoS/SSRF, eksploitasi keamanan, distribusi malware, atau aktivitas yang melanggar hukum Republik Indonesia dan kebijakan provider AI terkait.',
                        'Kami berhak membatasi atau menangguhkan key yang terindikasi melakukan penyalahgunaan yang mengganggu stabilitas server.',
                    ],
                },
            ],
        },
        disclaimer: {
            title: 'Penafian (Disclaimer)',
            subtitle: 'Batasan tanggung jawab terkait keluaran model AI, ketersediaan provider pihak ketiga, dan perangkat lunak.',
            updatedAt: 'Diperbarui: 5 Desember 2026',
            sections: [
                {
                    heading: '1. Keluaran Model AI Pihak Ketiga',
                    body: [
                        'AMVGateway bertindak sebagai router dan antarmuka orkestrasi teknis. Seluruh respons teks, kode, atau analisis dihasilkan oleh model AI pihak ketiga maupun model lokal yang Anda pilih.',
                        'Kami tidak menjamin akurasi, kelengkapan, atau kesesuaian keluaran AI untuk keputusan hukum, medis, keuangan, maupun produksi kritis tanpa verifikasi manusia.',
                    ],
                },
                {
                    heading: '2. Tidak Ada Afiliasi Resmi',
                    body: [
                        'Penyebutan merek, logo, atau nama provider seperti OpenAI, ChatGPT, Google Gemini, Anthropic Claude, DeepSeek, Groq, GitHub Copilot, OpenRouter, Ollama, dan lainnya hanya bersifat deskriptif untuk menunjukkan kompatibilitas API.',
                        'PT AMV Studio Development bukan bagian dari, dan tidak berafiliasi secara resmi dengan, perusahaan pemilik merek tersebut.',
                    ],
                },
                {
                    heading: '3. Ketersediaan Layanan ("AS IS")',
                    body: [
                        'Perangkat lunak open-source AMVGateway disediakan apa adanya ("AS IS") sesuai Lisensi MIT tanpa jaminan tersurat maupun tersirat.',
                        'Gangguan layanan akibat pemadaman upstream provider, batas kuota akun provider Anda, atau gangguan jaringan internet global berada di luar kendali kami.',
                    ],
                },
            ],
        },
    },
    en: {
        privacy: {
            title: 'Privacy Policy',
            subtitle: 'How AMVGateway (ai.amvsd.id) and PT AMV Studio Development handle data, BYOK credentials, and request telemetry.',
            updatedAt: 'Updated: December 5, 2026',
            sections: [
                {
                    heading: '1. Data Controller',
                    body: [
                        'AMVGateway (https://ai.amvsd.id) is operated by PT AMV Studio Development (Pekalongan, Central Java, Indonesia).',
                        'This policy covers the website, Hosted BYOK Console, API Gateway endpoints, and AMV Coding Agent CLI.',
                    ],
                },
                {
                    heading: '2. Information We Process',
                    body: [
                        'Provider Credentials (BYOK / OAuth): Upstream API keys or Consumer OAuth tokens stored in the Console are used strictly to route requests to your chosen AI providers.',
                        'Gateway API Keys (amv_...): Keys are stored using SHA-256 hashes for authentication, RPM rate limiting, RBAC, and daily token quota enforcement.',
                        'Usage Telemetry: We record operational metadata such as timestamps, provider/model slugs, token counts, HTTP status codes, cache hit/miss state, and estimated USD cost.',
                        'Manual QRIS Verification: For Hosted BYOK Pro activation via QRIS AMVSD (NMID: ID1026520211099), we only process the payment receipt and Console account email/username sent to our official WhatsApp (+62 813-9178-2567).',
                    ],
                },
                {
                    heading: '3. Self-Hosted & Local CLI Privacy',
                    body: [
                        'When you self-host AMVGateway or run AMV CLI in Standalone/local mode, all API keys, configurations, and session histories stay on your own server or workstation.',
                    ],
                },
                {
                    heading: '4. Security & Third-Party Providers',
                    body: [
                        'We enforce anti-SSRF URL validation on webhooks/plugins, per-key RBAC restrictions, and HTTPS transport encryption.',
                        'Inference requests forwarded through the gateway are subject to the privacy policies of the upstream AI providers you configure.',
                    ],
                },
                {
                    heading: '5. Your Rights & Contact',
                    body: [
                        'You may revoke API keys, remove providers, or request deletion of your Hosted Cloud account at any time via the Console or by contacting +62 813-9178-2567 / https://amvsd.id.',
                    ],
                },
            ],
        },
        terms: {
            title: 'Terms of Service',
            subtitle: 'Terms governing the open-source AMVGateway software and Hosted Cloud BYOK Pro service.',
            updatedAt: 'Updated: December 5, 2026',
            sections: [
                {
                    heading: '1. Open-Source License vs Hosted Service',
                    body: [
                        'The AMVGateway and AMV CLI source code is licensed under the MIT License for self-hosted use, modification, and distribution.',
                        'Hosted Cloud BYOK Pro on ai.amvsd.id is an optional managed service priced at Rp 49.000/month.',
                    ],
                },
                {
                    heading: '2. BYOK (Bring Your Own Key) Responsibility',
                    body: [
                        'Under Hosted BYOK plans, users provide their own upstream API keys or Consumer OAuth accounts and are solely responsible for upstream provider billing and policy compliance.',
                    ],
                },
                {
                    heading: '3. QRIS Payment & Manual Activation',
                    body: [
                        'Hosted BYOK Pro payments are accepted via official QRIS merchant AMVSD (NMID: ID1026520211099, Acquirer: DANA) in IDR.',
                        'Accounts are activated after sending payment proof to WhatsApp +62 813-9178-2567. Verified subscription payments are non-refundable except in cases of service failure on our side.',
                    ],
                },
                {
                    heading: '4. Acceptable Use',
                    body: [
                        'You may not use the gateway for automated abuse, DDoS/SSRF attacks, malware distribution, or unlawful activities. We reserve the right to suspend keys that threaten service stability.',
                    ],
                },
            ],
        },
        disclaimer: {
            title: 'Disclaimer',
            subtitle: 'Limitation of liability regarding AI model outputs, third-party providers, and software warranty.',
            updatedAt: 'Updated: December 5, 2026',
            sections: [
                {
                    heading: '1. Third-Party AI Outputs',
                    body: [
                        'AMVGateway acts solely as a technical routing and orchestration layer. All generated text, code, and responses originate from third-party or local AI models you select.',
                        'We do not warrant accuracy or fitness for legal, medical, financial, or safety-critical use without human review.',
                    ],
                },
                {
                    heading: '2. No Official Affiliation',
                    body: [
                        'References to OpenAI, ChatGPT, Google Gemini, Anthropic Claude, DeepSeek, Groq, GitHub Copilot, OpenRouter, Ollama, and other providers are solely for describing API compatibility. PT AMV Studio Development is not affiliated with or endorsed by those entities.',
                    ],
                },
                {
                    heading: '3. "AS IS" Basis',
                    body: [
                        'The open-source software is provided "AS IS" under the MIT License without warranties of any kind. Upstream provider outages or rate limits are outside our control.',
                    ],
                },
            ],
        },
    },
    zh: {
        privacy: {
            title: '隐私政策',
            subtitle: 'AMVGateway (ai.amvsd.id) 与 PT AMV Studio Development 如何处理数据、BYOK 凭据及请求日志。',
            updatedAt: '更新日期：2026年12月5日',
            sections: [
                {
                    heading: '1. 服务运营方',
                    body: [
                        'AMVGateway (https://ai.amvsd.id) 由 PT AMV Studio Development（印度尼西亚中爪哇省北加浪岸）运营。',
                        '本政策适用于本网站、Hosted BYOK 控制台、API 网关端点以及 AMV 编程代理 CLI。',
                    ],
                },
                {
                    heading: '2. 我们处理的数据',
                    body: [
                        '提供商凭据（BYOK / OAuth）：您在控制台配置的上游 API 密钥或消费者 OAuth 令牌仅用于将请求路由至您指定的 AI 提供商。',
                        '网关 API 密钥（amv_...）：密钥以 SHA-256 哈希形式存储，用于身份验证、RPM 限流、RBAC 权限控制与每日配额统计。',
                        '使用遥测：系统记录时间戳、提供商/模型标识、Token 数量、HTTP 状态码、缓存命中状态及美元估算成本。',
                        'QRIS 人工收款核验：通过 QRIS 商户 AMVSD（NMID: ID1026520211099）开通 Hosted BYOK Pro 时，我们仅处理您发送至官方 WhatsApp（+62 813-9178-2567）的付款凭证与控制台账号邮箱/用户名。',
                    ],
                },
                {
                    heading: '3. 自托管与本地 CLI 隐私',
                    body: [
                        '当您自托管部署 AMVGateway 或在独立/本地模式下运行 AMV CLI 时，所有密钥、配置与会话历史均保存在您自己的服务器或本地设备中。',
                    ],
                },
                {
                    heading: '4. 安全与第三方提供商',
                    body: [
                        '我们对 Webhook 与插件执行防 SSRF URL 校验、基于密钥的 RBAC 访问控制以及 HTTPS 传输加密。',
                        '转发至第三方 AI 提供商的推理请求受相应提供商隐私政策约束。',
                    ],
                },
                {
                    heading: '5. 用户权利与联系方式',
                    body: [
                        '您可随时在控制台吊销密钥、移除提供商或申请删除托管账号，也可通过 WhatsApp +62 813-9178-2567 或 https://amvsd.id 联系我们。',
                    ],
                },
            ],
        },
        terms: {
            title: '服务条款',
            subtitle: '关于开源软件 AMVGateway 与托管云 Hosted Cloud BYOK Pro 的使用条款。',
            updatedAt: '更新日期：2026年12月5日',
            sections: [
                {
                    heading: '1. 开源协议与托管服务',
                    body: [
                        'AMVGateway 与 AMV CLI 源代码基于 MIT 开源协议发布，允许自托管部署、修改与分发。',
                        'ai.amvsd.id 上的 Hosted Cloud BYOK Pro 为可选托管服务，订阅费用为 Rp 49.000/月。',
                    ],
                },
                {
                    heading: '2. BYOK（自带密钥）责任',
                    body: [
                        '在托管 BYOK 方案中，用户需自行提供上游 API 密钥或消费者 OAuth 账号，并自行承担上游提供商的 Token 费用与合规责任。',
                    ],
                },
                {
                    heading: '3. QRIS 付款与人工开通',
                    body: [
                        'Hosted BYOK Pro 通过官方 QRIS 商户 AMVSD（NMID: ID1026520211099，收单机构：DANA）以印尼盾（IDR）收款。',
                        '请将付款凭证发送至 WhatsApp +62 813-9178-2567 完成开通。已核验的订阅费用除我方系统故障外不予退还。',
                    ],
                },
                {
                    heading: '4. 禁止行为',
                    body: [
                        '禁止利用本网关进行自动化滥用、DDoS/SSRF 攻击、恶意软件分发或违法活动。我们保留暂停威胁服务稳定性的密钥的权利。',
                    ],
                },
            ],
        },
        disclaimer: {
            title: '免责声明',
            subtitle: '关于 AI 模型输出、第三方提供商可用性及开源软件担保的责任限制。',
            updatedAt: '更新日期：2026年12月5日',
            sections: [
                {
                    heading: '1. 第三方 AI 输出',
                    body: [
                        'AMVGateway 仅作为技术路由与编排层。所有生成文本、代码或分析均来自您所选的第三方或本地 AI 模型。',
                        '未经人工审核，我们不对输出内容在法律、医疗、金融或关键生产环境中的准确性作任何担保。',
                    ],
                },
                {
                    heading: '2. 无官方关联声明',
                    body: [
                        '页面提及 OpenAI、ChatGPT、Google Gemini、Anthropic Claude、DeepSeek、Groq、GitHub Copilot、OpenRouter、Ollama 等名称仅用于说明 API 兼容性。PT AMV Studio Development 与上述品牌不存在官方隶属或背书关系。',
                    ],
                },
                {
                    heading: '3. 按原样提供（AS IS）',
                    body: [
                        '开源软件依 MIT 协议按“原样”（AS IS）提供，不附带任何明示或暗示担保。上游提供商中断或限流不在我方控制范围内。',
                    ],
                },
            ],
        },
    },
};

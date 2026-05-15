// All component type definitions grouped by category
export const COMPONENT_GROUPS = [
  {
    id: 'compute',
    label: 'Compute',
    icon: 'server',
    items: [
      { type: 'web_server',    label: 'Web Server' },
      { type: 'app_server',    label: 'App Server' },
      { type: 'load_balancer', label: 'Load Balancer' },
      { type: 'container',     label: 'Container' },
      { type: 'vm',            label: 'Virtual Machine' },
    ]
  },
  {
    id: 'data',
    label: 'Data',
    icon: 'database',
    items: [
      { type: 'sql_db',          label: 'SQL Database' },
      { type: 'nosql_db',        label: 'NoSQL Database' },
      { type: 'cache',           label: 'Cache (Redis)' },
      { type: 'data_warehouse',  label: 'Data Warehouse' },
      { type: 'message_queue',   label: 'Message Queue' },
    ]
  },
  {
    id: 'network',
    label: 'Network',
    icon: 'network',
    items: [
      { type: 'firewall',    label: 'Firewall' },
      { type: 'cdn',         label: 'CDN' },
      { type: 'dns',         label: 'DNS' },
      { type: 'api_gateway', label: 'API Gateway' },
      { type: 'vpn',         label: 'VPN' },
    ]
  },
  {
    id: 'storage',
    label: 'Storage',
    icon: 'storage',
    items: [
      { type: 'object_storage', label: 'Object Storage' },
      { type: 'file_storage',   label: 'File Storage' },
      { type: 'backup',         label: 'Backup' },
    ]
  },
  {
    id: 'external',
    label: 'External',
    icon: 'external',
    items: [
      { type: 'user_client',    label: 'User / Client' },
      { type: 'internet',       label: 'Internet' },
      { type: 'third_party_api', label: 'Third-party API' },
    ]
  },
  {
    id: 'security',
    label: 'Security',
    icon: 'security',
    items: [
      { type: 'waf',          label: 'WAF' },
      { type: 'auth_service', label: 'Auth Service' },
      { type: 'cert_manager', label: 'Cert Manager' },
    ]
  }
];

// Flat map for quick lookup
export const COMPONENT_MAP = {};
COMPONENT_GROUPS.forEach(g => {
  g.items.forEach(item => {
    COMPONENT_MAP[item.type] = { ...item, group: g.id };
  });
});

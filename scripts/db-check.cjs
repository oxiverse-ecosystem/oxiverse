const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
(async () => {
  try {
    const b = await p.$queryRawUnsafe('select count(*)::int as n from public."Blog"');
    const u = await p.$queryRawUnsafe('select count(*)::int as n from public."User"');
    const db = await p.$queryRawUnsafe('select current_database() as d, inet_server_addr()::text as host');
    console.log('CONNECT OK   blogs=' + b[0].n + '  users=' + u[0].n + '  db=' + db[0].d + '  server=' + db[0].host);
  } catch (e) {
    console.log('CONNECT FAIL ' + String(e.message).split('\n').slice(0, 4).join(' | '));
  } finally {
    await p.$disconnect();
  }
})();

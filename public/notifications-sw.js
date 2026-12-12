/* global self, clients, fetch, URL */
// No fetch handler or cache is installed by this worker.
self.addEventListener('push', (event) => {
  event.waitUntil((async () => {
    let data
    try { data = event.data.json() } catch { return }
    if (!/^[a-f0-9-]{36}$/i.test(data.notificationId || '') || !/^[a-f0-9-]{36}$/i.test(data.deviceId || '')) return
    const response = await fetch('/api/notifications/push/' + data.notificationId + '?device=' + data.deviceId, { credentials: 'include', cache: 'no-store' })
    if (!response.ok) return
    const body = await response.json()
    await self.registration.showNotification(body.brand, {
      body: 'Há uma atualização na sua conta. Abra a plataforma para conferir.',
      icon: body.icon, tag: data.notificationId, data: { destination: body.destination },
    })
  })())
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil((async () => {
    const path = event.notification.data?.destination
    const target = new URL(path || '/', self.location.origin)
    if (target.origin !== self.location.origin || !path?.startsWith('/') || path.startsWith('//')) return
    const existing = (await clients.matchAll({ type: 'window' })).find((client) => new URL(client.url).origin === target.origin)
    if (existing) { await existing.navigate(target.href); await existing.focus() }
    else await clients.openWindow(target.href)
  })())
})

self.addEventListener("push", (event) => {
    let data = { title: "Evacuation alert", body: "Follow the emergency guidance now." }
    try {
        data = event.data.json()
    } catch {
        // Use the default emergency message when the payload is unavailable.
    }
    event.waitUntil(self.registration.showNotification(data.title, {
        body: data.body,
        icon: "/icon-192.png",
        vibrate: [300, 150, 300, 150, 500],
        requireInteraction: true,
        tag: "evacuation-alert",
    }))
})

self.addEventListener("notificationclick", (event) => {
    event.notification.close()
    event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
        const existing = windows.find((client) => "focus" in client)
        if (existing) return existing.focus()
        return clients.openWindow("/")
    }))
})
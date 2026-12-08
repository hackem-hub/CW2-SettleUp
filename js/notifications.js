(function () {
  const storageKey = "settleupNotifications";
  const wrapper = document.querySelector(".notifications-wrapper");
  const button = document.getElementById("notificationsButton");
  const badge = document.getElementById("notificationsBadge");
  const panel = document.getElementById("notificationsPanel");
  const list = document.getElementById("notificationsList");

  function getNotifications() {
    const notifications = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(notifications) ? notifications : [];
  }

  function saveNotifications(notifications) {
    localStorage.setItem(storageKey, JSON.stringify(notifications));
  }

  function formatTime(value) {
    const createdAt = new Date(value);
    if (Number.isNaN(createdAt.getTime())) return "";

    const minutesAgo = Math.floor((Date.now() - createdAt.getTime()) / 60000);
    if (minutesAgo < 1) return "Just now";
    if (minutesAgo < 60) return minutesAgo + "m ago";

    const hoursAgo = Math.floor(minutesAgo / 60);
    if (hoursAgo < 24) return hoursAgo + "h ago";

    return createdAt.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short"
    });
  }

  function renderNotifications() {
    const notifications = getNotifications();
    const currentUser = localStorage.getItem("settleupCurrentUser") || "";
    const visibleNotifications = notifications.filter(function (notification) {
      return !notification.recipient || notification.recipient === currentUser;
    });
    const unreadCount = visibleNotifications.filter(function (notification) {
      return !notification.read;
    }).length;

    badge.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
    badge.hidden = unreadCount === 0;
    button.setAttribute(
      "aria-label",
      unreadCount ? "Notifications, " + unreadCount + " unread" : "Notifications"
    );

    list.replaceChildren();

    const recentNotifications = visibleNotifications.slice(0, 12);
    if (recentNotifications.length === 0) {
      const empty = document.createElement("p");
      empty.className = "notifications-empty";
      empty.textContent = "You're all caught up.";
      list.appendChild(empty);
      return;
    }

    recentNotifications.forEach(function (notification) {
      const item = document.createElement("div");
      item.className = notification.read
        ? "notification-item"
        : "notification-item notification-unread";

      const message = document.createElement("p");
      message.className = "notification-message";
      message.textContent = notification.message;

      const time = document.createElement("small");
      time.className = "notification-time";
      time.textContent = formatTime(notification.createdAt);

      item.append(message, time);
      list.appendChild(item);
    });
  }

  function closePanel() {
    panel.hidden = true;
    button.setAttribute("aria-expanded", "false");
  }

  button.addEventListener("click", function (event) {
    event.stopPropagation();

    if (!panel.hidden) {
      closePanel();
      return;
    }

    const currentUser = localStorage.getItem("settleupCurrentUser") || "";
    const notifications = getNotifications().map(function (notification) {
      return !notification.recipient || notification.recipient === currentUser
        ? Object.assign({}, notification, { read: true })
        : notification;
    });
    saveNotifications(notifications);
    renderNotifications();
    panel.hidden = false;
    button.setAttribute("aria-expanded", "true");
  });

  document.addEventListener("click", function (event) {
    if (!wrapper.contains(event.target)) closePanel();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !panel.hidden) {
      closePanel();
      button.focus();
    }
  });

  window.addEventListener("settleupNotification", function (event) {
    const message = event.detail && event.detail.message;
    if (typeof message !== "string" || !message) return;

    const notification = {
      message: message,
      createdAt: new Date().toISOString(),
      read: false
    };
    if (typeof event.detail.recipient === "string") {
      notification.recipient = event.detail.recipient;
    }

    const notifications = getNotifications();
    notifications.unshift(notification);
    saveNotifications(notifications);
    renderNotifications();
  });

  window.addEventListener("settleupDataChanged", renderNotifications);

  window.addEventListener("storage", function (event) {
    if (event.key === storageKey || event.key === "settleupCurrentUser") {
      renderNotifications();
    }
  });

  renderNotifications();
})();

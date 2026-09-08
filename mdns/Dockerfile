FROM alpine:3.21
RUN apk add --no-cache avahi avahi-tools dbus && rm -f /etc/avahi/services/*.service
COPY avahi-daemon.conf /etc/avahi/avahi-daemon.conf
COPY http.service /etc/avahi/services/http.service
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh
ENV MDNS_HOSTS="gym.local"
ENTRYPOINT ["/entrypoint.sh"]

FROM clamav/clamav@sha256:46eb6eaa5c37f92e472b9347090a5bb09f6d2ed57a0fce36af0843ddea98eddd

RUN sed -i -E '/^[[:space:]]*#?[[:space:]]*(MaxThreads|MaxQueue|ConcurrentDatabaseReload|StreamMaxLength|AlertExceedsMax)[[:space:]]/d' /etc/clamav/clamd.conf \
    && printf '\nMaxThreads 2\nMaxQueue 4\nConcurrentDatabaseReload no\nStreamMaxLength 5M\nAlertExceedsMax yes\n' >> /etc/clamav/clamd.conf
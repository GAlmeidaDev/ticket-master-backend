# Debezium 3.x PostgreSQL connector is built with JDK 21; cp-kafka-connect 7.5 ships Java 11 and cannot load it.
# Use official Debezium Connect (Java 21) and add the Confluent Elasticsearch sink from Hub in a separate stage.

FROM confluentinc/cp-kafka-connect:7.5.3 AS es-hub
USER root
RUN confluent-hub install --no-prompt confluentinc/kafka-connect-elasticsearch:latest

FROM quay.io/debezium/connect:3.2
USER root
COPY --from=es-hub /usr/share/confluent-hub-components/confluentinc-kafka-connect-elasticsearch \
  /kafka/connect/confluentinc-kafka-connect-elasticsearch
RUN chown -R kafka:kafka /kafka/connect/confluentinc-kafka-connect-elasticsearch
USER kafka

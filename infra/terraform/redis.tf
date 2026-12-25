resource "aws_elasticache_subnet_group" "main" {
  name       = var.project
  subnet_ids = aws_subnet.public[*].id
}

# One node, cluster mode disabled: the app's Lua scripts need all keys on one shard.
# The node has no public IP and its security group admits only the app tasks.
resource "aws_elasticache_replication_group" "main" {
  replication_group_id = var.project
  description          = "${var.project} redis"

  engine               = "redis"
  engine_version       = "7.1"
  parameter_group_name = "default.redis7"
  node_type            = var.redis_node_type
  port                 = 6379

  num_cache_clusters         = 1
  automatic_failover_enabled = false
  at_rest_encryption_enabled = true
  transit_encryption_enabled = false
  apply_immediately          = true

  subnet_group_name  = aws_elasticache_subnet_group.main.name
  security_group_ids = [aws_security_group.redis.id]
}

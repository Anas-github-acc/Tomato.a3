resource "aws_ecs_cluster" "main" {
  name = var.project
}

resource "aws_ecs_cluster_capacity_providers" "main" {
  cluster_name       = aws_ecs_cluster.main.name
  capacity_providers = ["FARGATE"]

  default_capacity_provider_strategy {
    capacity_provider = "FARGATE"
    weight            = 1
  }
}

resource "aws_ecs_task_definition" "app" {
  family                   = var.project
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = var.task_cpu
  memory                   = var.task_memory
  execution_role_arn       = aws_iam_role.execution.arn
  task_role_arn            = aws_iam_role.task.arn

  runtime_platform {
    cpu_architecture        = "ARM64"
    operating_system_family = "LINUX"
  }

  # No container healthCheck: the distroless image has no shell or curl, so it
  # would always fail. The ALB target group checks /healthz instead.
  container_definitions = jsonencode([
    {
      name      = local.container_name
      image     = "${aws_ecr_repository.app.repository_url}:${var.image_tag}"
      essential = true

      portMappings = [
        { containerPort = local.container_port, protocol = "tcp" }
      ]

      # Anything not listed here uses the default in internal/config.
      environment = [
        for name, value in {
          APP_ENV                     = "production"
          PORT                        = tostring(local.container_port)
          LOG_LEVEL                   = "info"
          ENABLE_EVAL_HOOKS           = var.enable_eval_hooks
          DEMO_AUTO_DISPATCH          = var.demo_auto_dispatch
          H3_RESOLUTION               = "9"
          DISPATCH_RADIUS_METERS      = "3000"
          DISPATCH_OFFER_TIMEOUT_SEC  = "30"
          DISPATCH_WORKER_CONCURRENCY = "64"
          RIDER_OFFLINE_AFTER_SEC     = "60"
        } : { name = name, value = value }
      ]

      secrets = concat(
        [for key, p in aws_ssm_parameter.secret : { name = key, valueFrom = p.arn }],
        # Plain parameters, injected this way so SSM edits apply on redeploy.
        [for key, p in aws_ssm_parameter.ai_setting : { name = key, valueFrom = p.arn }],
        [{ name = "REDIS_URL", valueFrom = aws_ssm_parameter.redis_url.arn }],
      )

      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = aws_cloudwatch_log_group.app.name
          "awslogs-region"        = var.aws_region
          "awslogs-stream-prefix" = local.container_name
        }
      }
    }
  ])
}

resource "aws_ecs_service" "app" {
  name            = var.project
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.app.arn
  desired_count   = var.desired_count
  launch_type     = "FARGATE"

  # Lets a one-task service replace itself without needing spare capacity.
  deployment_minimum_healthy_percent = 0
  deployment_maximum_percent         = 200
  health_check_grace_period_seconds  = 60

  network_configuration {
    subnets          = aws_subnet.public[*].id
    security_groups  = [aws_security_group.ecs_tasks.id]
    assign_public_ip = true
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.app.arn
    container_name   = local.container_name
    container_port   = local.container_port
  }

  depends_on = [
    aws_lb_listener.http,
    aws_iam_role_policy.execution_secrets,
    aws_iam_role_policy_attachment.execution,
    aws_route_table_association.public,
  ]
}

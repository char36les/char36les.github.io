# Charles Nixon Portfolio - CloudFormation templates

Small AWS CloudFormation templates I wrote for a cloud portfolio. They are for sandbox use.

**Status:** validated with cfn-lint, deployed and tested in a sandbox account in December 2026.

| Template | What it builds |
| --- | --- |
| `vpc.yaml` | Two-AZ VPC with public and private subnets, internet gateway and an optional NAT gateway |
| `sg.yaml` | Layered security groups: load balancer, admin host and app servers |
| `alb-asg.yaml` | Application Load Balancer and an Auto Scaling group with CPU target tracking |
| `s3.yaml` | Private, versioned, encrypted S3 bucket with lifecycle rules |
| `rds.yaml` | Private MySQL database with a generated password held in Secrets Manager |

## Deploy order

1. `vpc.yaml`
2. `sg.yaml` (needs the VPC id and your own public IP range)
3. `alb-asg.yaml` (needs the VPC, subnet and security group outputs)
4. `rds.yaml` (needs the VPC, private subnet and app security group outputs)
5. `s3.yaml` (standalone)

Example:

```
aws cloudformation validate-template --template-body file://vpc.yaml
aws cloudformation create-stack --stack-name portfolio-vpc --template-body file://vpc.yaml
```

## Cost and clean-up

The NAT gateway, load balancer and RDS instance are billed while they run. Delete each stack when you finish. The S3 bucket is retained on stack deletion by design, so empty and delete it yourself.

## Known limits

- The load balancer uses HTTP only. A production build would add an ACM certificate and HTTPS.
- One NAT gateway serves both private subnets, so outbound access is not resilient to losing that AZ.
- No monitoring or alarms beyond the scaling policy.

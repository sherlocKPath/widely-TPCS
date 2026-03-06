# Job Status (job_status table)

| status_code    | status_name          | display_order | is_active |
|----------------|----------------------|---------------|-----------|
| PENDING_MAT    | รอเบิกวัตถุดิบ        | 10            | 1         |
| MAT_ISSUED     | เบิกวัตถุดิบเรียบร้อย  | 20            | 1         |
| IN_PRODUCTION  | กำลังผลิต             | 30            | 1         |
| COMPLETED      | ผลิตเสร็จ             | 40            | 1         |

## SQL

```sql
INSERT INTO `job_status` (`status_code`, `status_name`, `display_order`, `is_active`) VALUES
('PENDING_MAT', 'รอเบิกวัตถุดิบ', 10, 1),
('MAT_ISSUED', 'เบิกวัตถุดิบเรียบร้อย', 20, 1),
('IN_PRODUCTION', 'กำลังผลิต', 30, 1),
('COMPLETED', 'ผลิตเสร็จ', 40, 1);
```

namespace TPCS.Api.DTOs.Production;

/// <summary>ข้อมูลประกอบการยืนยันลบ Production Order (ทั้ง session) บนหน้า list</summary>
public class ProductionOrderDeleteInfoDto
{
    public string JobNo { get; set; } = "";
    public string StatusCode { get; set; } = "";
    public bool IsCompleted { get; set; }

    /// <summary>true = งานนี้มีข้อมูลขั้นถัดไปแล้ว (ตัด/แกะ/เข้าคลัง) → แสดงคำเตือน</summary>
    public bool HasDownstream { get; set; }

    public int RollCount { get; set; }
}

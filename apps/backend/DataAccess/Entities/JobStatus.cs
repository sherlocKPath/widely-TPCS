using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class JobStatus
{
    public string StatusCode { get; set; } = null!;

    public string StatusName { get; set; } = null!;

    public int DisplayOrder { get; set; }

    public bool? IsActive { get; set; }

    public virtual ICollection<JobOrder> JobOrders { get; set; } = new List<JobOrder>();
}

package com.complaint_service.dto;

import com.complaint_service.enums.ComplaintPriority;
import com.complaint_service.enums.ComplaintType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateComplaintRequest {

    @NotNull(message = "Booking không được để trống")
    private Long bookingId;

    @NotNull(message = "Loại khiếu nại không được để trống")
    private ComplaintType complaintType;

    @NotBlank(message = "Tiêu đề không được để trống")
    private String title;

    @NotBlank(message = "Nội dung không được để trống")
    private String description;

    @NotNull(message = "Mức độ ưu tiên không được để trống")
    private ComplaintPriority priority;

}
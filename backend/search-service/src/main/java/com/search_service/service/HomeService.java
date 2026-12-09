
package com.search_service.service;

import com.search_service.dto.response.HomeServiceResponse;
import com.search_service.dto.response.HomeServicePageResponse;

public interface HomeService {

    // Dữ liệu xem trước trên Home.
    HomeServiceResponse getHome(
            boolean discountOnly
    );

    // Danh sách khi bấm Xem tất cả.
    HomeServicePageResponse getServicePage(

            String group,

            String cursor,

            int size
    );
}

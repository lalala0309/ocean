package com.chat_service.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class StaticResourceConfig implements WebMvcConfigurer {

    /*
     * ========================================================
     * CHAT UPLOAD RESOURCE CONFIG
     * ========================================================
     */

    @Value("${chat.upload-url-path}")
    private String uploadUrlPath;

    @Value("${chat.upload-resource-location}")
    private String uploadResourceLocation;

    /*
     * ========================================================
     * STATIC RESOURCE MAPPING
     * ========================================================
     */
    @Override
    public void addResourceHandlers(
            ResourceHandlerRegistry registry) {

        registry
                .addResourceHandler(uploadUrlPath)
                .addResourceLocations(uploadResourceLocation);
    }
}

package com.review_service.config;

import java.nio.file.Path;
import java.nio.file.Paths;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebMvcConfig implements WebMvcConfigurer {

    @Value("${app.upload.review-dir:uploads/reviews}")
    private String reviewUploadDir;

    @Override
    public void addResourceHandlers(
            ResourceHandlerRegistry registry
    ) {

        Path uploadPath =
                Paths.get(reviewUploadDir)
                        .toAbsolutePath()
                        .normalize();

        String resourceLocation =
                uploadPath.toUri().toString();

        if (!resourceLocation.endsWith("/")) {

            resourceLocation += "/";
        }

        registry
                .addResourceHandler("/uploads/reviews/**")
                .addResourceLocations(resourceLocation);
    }
}
package com.thienpm.footballclub;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;


@SpringBootApplication
@ConfigurationPropertiesScan
public class FootballClubApplication {

    public static void main(String[] args) {
        SpringApplication.run(FootballClubApplication.class, args);
    }

}

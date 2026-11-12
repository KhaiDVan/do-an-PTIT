package com.web.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonManagedReference;
import com.web.enums.ProductCondition;
import lombok.Getter;
import lombok.Setter;

import javax.persistence.*;
import java.sql.Date;
import java.sql.Time;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "product")
@Getter
@Setter
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    private String code;

    private String name;

    private Double price;

    private Double oldPrice;

    private String imageBanner;

    private String description;

    private Date createdDate;

    private Time createdTime;

    private Integer quantitySold;

    private String screen;

    private String frontCamera;

    private String backCamera;

    private String operaSystem;

    private String cpu;

    private String material;

    private String accessory;

    private String specialFeature;

    private String sim;

    private String securityInfor;

    private String mobileNetwork;

    private Boolean deleted = false;


    // ===== Pin & sạc =====
    private Integer batteryCapacity;   // mAh
    private Integer chargingPower;     // W
    private Boolean wirelessCharging;

    // ===== Kết nối =====
    private Boolean nfc;
    private String bluetooth;          // vd: 5.3
    private String wifi;               // vd: Wi-Fi 6E
    private String gps;                // vd: GPS, GLONASS, Galileo
    private String chargingPort;       // USB-C / Lightning
    private Boolean headphoneJack;

    // ===== Thiết kế =====
    private String dimensions;         // vd: 146.7 x 71.5 x 7.8 mm
    private Double weight;             // gram
    private String waterResistance;    // vd: IP68

    // ===== Khác =====
    private String gpu;
    private Date releaseDate;
    private Integer warrantyMonths;

    @Enumerated(EnumType.STRING)
    private ProductCondition productCondition;

    @ManyToOne
    @JoinColumn(name = "trademark_id")
    private TradeMark tradeMark;

    @ManyToOne
    @JoinColumn(name = "category_id")
    private Category category;

    @OneToMany(mappedBy = "product", cascade = CascadeType.REMOVE)
    @JsonManagedReference
    private List<ProductImage> productImages = new ArrayList<>();

    @OneToMany(mappedBy = "product", cascade = CascadeType.REMOVE)
    @JsonManagedReference
    private List<ProductStorage> productStorages = new ArrayList<>();
}
